import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import matter from "gray-matter";
import sharp from "sharp";
import { z } from "zod";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkSmartypants from "remark-smartypants";
import remarkMath from "remark-math";
import remarkDirective from "remark-directive";
import remarkGithubAdmonitions from "remark-github-admonitions-to-directives";
import remarkSectionize from "remark-sectionize";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypeComponents from "rehype-components";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import { toString as mdText } from "mdast-util-to-string";
import { toString as htmlText } from "hast-util-to-string";
import { toHtml } from "hast-util-to-html";
import readingTime from "reading-time";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { parseDocument, DomUtils } from "htmlparser2";
import { ExpressiveCode, loadShikiTheme, type BundledShikiTheme } from "expressive-code";
import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";
import { pluginCollapsibleSections } from "@expressive-code/plugin-collapsible-sections";
import type { Element, Root as HtmlRoot } from "hast";
import type { Root as MarkdownRoot, Code } from "mdast";
import { h } from "hastscript";
import { siteConfig, profileConfig, expressiveCodeConfig } from "../../src/config";
import { PAGE_SIZE } from "../../src/constants/constants";
import { iconNames } from "../../src/lib/icon-names";
import { pluginLanguageBadge } from "../../src/plugins/expressive-code/language-badge";
import { pluginCustomCopyButton } from "../../src/plugins/expressive-code/custom-copy-button";
import { parseDirectiveNode } from "../../src/plugins/remark-directive-rehype.js";
import { AdmonitionComponent } from "../../src/plugins/rehype-component-admonition.mjs";
import { syncLaunches } from "./sync-launches";
import type { ContentIndex, CompiledPost, CompiledProject, Heading, ImageAsset, PostSummary, ProjectSummary } from "../../src/lib/content-types";

const root = process.cwd();
const output = path.join(root, "src/generated");
const assetDir = path.join(root, "public/_generated/assets");
const development = process.argv.includes("--dev");
if (!development) {
  // 仅清理本项目明确拥有的生成资源目录，防止开发草稿图片残留到生产产物。
  const expected = path.resolve(root, "public", "_generated", "assets");
  if (assetDir !== expected || !assetDir.startsWith(path.resolve(root, "public") + path.sep)) throw new Error("Unsafe generated asset directory");
  await fs.rm(assetDir, { recursive: true, force: true });
}
await fs.mkdir(path.join(output, "posts"), { recursive: true });
await fs.mkdir(path.join(output, "projects"), { recursive: true });
await fs.mkdir(assetDir, { recursive: true });

// 只输出正在使用的图标，首屏离线 SVG 渲染，不把整套图标库送到浏览器。
const require = createRequire(import.meta.url);
const selectedIcons: Record<string, { body: string; width: number; height: number; rotate?: number; hFlip?: boolean; vFlip?: boolean }> = {};
for (const name of new Set([...Object.values(iconNames), ...profileConfig.links.map(link => link.icon)])) {
  const [collectionName, iconName] = name.split(":");
  if (!/^[\w-]+$/.test(collectionName) || !/^[\w-]+$/.test(iconName || "")) throw new Error(`Invalid icon name: ${name}`);
  const collection = require(`@iconify-json/${collectionName}/icons.json`);
  const alias = collection.aliases?.[iconName];
  const definition = collection.icons[iconName] || (alias ? { ...collection.icons[alias.parent], ...alias } : undefined);
  if (!definition?.body) throw new Error(`Configured icon is missing: ${name}`);
  selectedIcons[name] = { ...definition, width: definition.width || collection.width || 16, height: definition.height || collection.height || 16 };
}
await fs.writeFile(path.join(output, "icons.json"), JSON.stringify(selectedIcons));

const frontmatter = z.object({
  title: z.string(), published: z.coerce.date(), updated: z.coerce.date().optional(),
  draft: z.boolean().default(false), description: z.string().default(""),
  image: z.string().default(""), showCover: z.boolean().default(true),
  tags: z.array(z.string()).default([]), category: z.string().nullable().default(""),
  lang: z.string().default(""), slug: z.string().optional(),
});
const projectFrontmatter = z.object({
  title: z.string(), published: z.coerce.date(), updated: z.coerce.date().optional(),
  draft: z.boolean().default(false), description: z.string().default(""),
  image: z.string().default(""), showCover: z.boolean().default(true),
  lang: z.string().default(""), slug: z.string().optional(),
  featured: z.object({
    order: z.number().int().positive(), title: z.string().optional(),
    label: z.string().optional(), brief: z.string().optional(),
    artwork: z.string().regex(/^\/(?!\/)/).optional(),
    icon: z.enum(["adjust", "globe", "rocket"]).optional(),
    stars: z.number().int().nonnegative().optional(),
  }).optional(),
  projectLinks: z.array(z.object({ label: z.string().min(1), url: z.string().url(), icon: z.enum(["github", "website"]) })).default([]),
  projectStats: z.array(z.object({
    label: z.string().min(1), value: z.string().min(1).optional(),
    sourceUrl: z.string().url().optional(), valuePath: z.string().min(1).optional(),
  }).refine(stat => stat.value || stat.sourceUrl, "A project stat needs a value or sourceUrl")).default([]),
});
const ec = new ExpressiveCode({
  themes: [await loadShikiTheme(expressiveCodeConfig.theme as BundledShikiTheme)],
  plugins: [pluginLineNumbers(), pluginCollapsibleSections(), pluginLanguageBadge(), pluginCustomCopyButton()],
  defaultProps: { wrap: true, overridesByLang: { shellsession: { showLineNumbers: false } } },
  frames: { showCopyToClipboardButton: false },
  styleOverrides: { codeBackground: "var(--codeblock-bg)", borderRadius: "0.75rem", codeFontSize: "0.875rem", codeFontFamily: "'JetBrains Mono Variable', monospace" },
});
const codeStyles = new Set<string>();
const assets = new Map<string, Promise<ImageAsset>>();
const textParser = new MarkdownIt();

// 本地图片在构建时统一处理，正文和封面使用同一资源清单。
function imageAsset(source: string, base: string): Promise<ImageAsset> {
  if (!source || /^(?:https?:|data:|\/\/|\/)/i.test(source)) return Promise.resolve({ src: source });
  const full = path.resolve(base, decodeURIComponent(source));
  const allowedRoot = path.resolve(root, "src") + path.sep;
  if (!full.startsWith(allowedRoot)) throw new Error(`Image escapes src: ${source}`);
  const cached = assets.get(full);
  if (cached) return cached;
  const task = (async () => {
    const bytes = await fs.readFile(full);
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    const extension = path.extname(full).toLowerCase();
    const original = `${hash}-original${extension}`;
    await fs.writeFile(path.join(assetDir, original), bytes);
    if (extension === ".svg" || extension === ".gif") return { src: `/_generated/assets/${original}`, originalSrc: `/_generated/assets/${original}` };
    const result = await sharp(bytes).rotate().webp({ quality: 85 }).toBuffer({ resolveWithObject: true });
    await fs.writeFile(path.join(assetDir, `${hash}.webp`), result.data);
    return { src: `/_generated/assets/${hash}.webp`, originalSrc: `/_generated/assets/${original}`, width: result.info.width, height: result.info.height };
  })();
  assets.set(full, task);
  return task;
}

function githubCard(properties: Record<string, unknown>) {
  const repo = String(properties.repo || "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return h("span", "Invalid GitHub repository");
  const [owner, name] = repo.split("/");
  return h("a", { class: "card-github no-styling", href: `https://github.com/${repo}`, target: "_blank", rel: "noopener noreferrer", "data-github-repo": repo }, [
    h("div", { class: "gc-titlebar" }, [
      h("div", { class: "gc-titlebar-left" }, [
        h("div", { class: "gc-owner" }, [h("span", { class: "gc-avatar", "aria-hidden": "true" }), h("span", { class: "gc-user" }, owner)]),
        h("span", { class: "gc-divider", "aria-hidden": "true" }, "/"),
        h("span", { class: "gc-repo" }, name),
      ]),
      h("span", { class: "github-logo", "aria-hidden": "true" }),
    ]),
    h("div", { class: "gc-description" }, "GitHub repository"),
    h("div", { class: "gc-infobar" }, [
      h("span", { class: "gc-stars", "aria-label": "Stars" }, "—"),
      h("span", { class: "gc-forks", "aria-label": "Forks" }, "—"),
      h("span", { class: "gc-license", "aria-label": "License" }, "—"),
      h("span", { class: "gc-language" }, ""),
    ]),
  ]);
}

async function compile(body: string, source: string) {
  let words = 0;
  let minutes = 1;
  let excerpt = "";
  let plainText = "";
  const headings: Heading[] = [];
  const references: NonNullable<PostSummary["references"]> = [];
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkMath)
    .use(() => (tree: MarkdownRoot) => {
      plainText = mdText(tree);
      const timing = readingTime(plainText);
      words = timing.words;
      minutes = Math.max(1, Math.round(timing.minutes));
      const firstParagraph = tree.children.find(node => node.type === "paragraph");
      excerpt = firstParagraph ? mdText(firstParagraph) : "";
    })
    .use(remarkSmartypants).use(remarkGithubAdmonitions).use(remarkDirective).use(parseDirectiveNode).use(remarkSectionize)
    .use(() => async (tree: MarkdownRoot) => {
      const nodes: Code[] = [];
      visit(tree, "code", node => { nodes.push(node); });
      for (const node of nodes) {
        const rendered = await ec.render({ code: node.value, language: node.lang || "text", meta: node.meta || "" });
        for (const style of rendered.styles) codeStyles.add(style);
        Object.assign(node, { type: "html", value: toHtml(rendered.renderedGroupAst) });
      }
    })
    .use(remarkRehype, { allowDangerousHtml: true }).use(rehypeRaw)
    .use(rehypeKatex).use(rehypeSlug)
    .use(rehypeComponents, { components: {
      github: githubCard,
      ...Object.fromEntries(["note", "tip", "important", "caution", "warning"].map(type => [type, (props: { title?: string }, children: Parameters<typeof AdmonitionComponent>[1]) => AdmonitionComponent(props, children, type as "note")])),
    } })
    .use(() => async (tree: HtmlRoot) => {
      const images: Element[] = [];
      visit(tree, "element", node => {
        if (/^h[1-6]$/.test(node.tagName)) headings.push({ depth: Number(node.tagName[1]), slug: String(node.properties.id || ""), text: htmlText(node) });
        // 只提取正文中已有的论文直链，忽略出版商首页和重复引用。
        if (node.tagName === "a" && typeof node.properties.href === "string") {
          const url = node.properties.href;
          const source = /^https:\/\/ieeexplore\.ieee\.org\/document\/\d+/i.test(url) ? "IEEE Xplore"
            : /^https:\/\/(?:dx\.)?doi\.org\/10\.\d+\/.+/i.test(url) ? "DOI" : null;
          if (source && !references.some(ref => ref.url === url)) references.push({ label: htmlText(node).trim() || source, url, source });
        }
        if (node.tagName === "img") images.push(node);
      });
      for (const image of images) {
        const asset = await imageAsset(String(image.properties.src || ""), path.dirname(source));
        Object.assign(image.properties, { src: asset.src, loading: "lazy", decoding: "async", ...(asset.width ? { width: asset.width, height: asset.height } : {}), ...(asset.originalSrc ? { "data-original-src": asset.originalSrc } : {}) });
      }
    })
    .use(rehypeAutolinkHeadings, { behavior: "append", properties: { className: ["anchor"], "data-pagefind-ignore": true }, content: h("span", { class: "anchor-icon", "aria-hidden": "true" }, "#") })
    .use(rehypeStringify);
  const result = await processor.process(body);
  return { html: String(result), headings, words, minutes, excerpt, plainText, ...(references.length ? { references } : {}) };
}

async function files(directory: string, excludeReadme = false): Promise<string[]> {
  let entries: import("node:fs").Dirent[];
  try { entries = await fs.readdir(directory, { withFileTypes: true }); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return []; throw error; }
  const groups = await Promise.all(entries.map(entry => entry.isDirectory() ? files(path.join(directory, entry.name), excludeReadme) : Promise.resolve(entry.name.endsWith(".md") && !(excludeReadme && entry.name.toLowerCase() === "readme.md") ? [path.join(directory, entry.name)] : [])));
  return groups.flat().sort();
}

const posts: CompiledPost[] = [];
const projects: CompiledProject[] = [];
const search: { title: string; url: string; text: string }[] = [];
const postRoot = path.join(root, "src/content/posts");
for (const source of await files(postRoot)) {
  const parsed = matter(await fs.readFile(source, "utf8"));
  const data = frontmatter.parse(parsed.data);
  if (data.draft && !development) continue;
  const slug = (data.slug || path.relative(postRoot, source).replace(/\\/g, "/").replace(/\.md$/, "").toLowerCase().replace(/\s+/g, "-")).replace(/^\/+|\/+$/g, "");
  if (!slug || slug.split("/").some(part => part === "." || part === "..")) throw new Error(`Invalid slug: ${slug}`);
  if (posts.some(post => post.slug === slug)) throw new Error(`Duplicate slug: ${slug}`);
  const compiled = await compile(parsed.content, source);
  const rssTree = parseDocument(textParser.render(parsed.content));
  for (const image of DomUtils.findAll(node => node.name === "img", rssTree.children)) {
    const asset = await imageAsset(image.attribs.src || "", path.dirname(source));
    image.attribs.src = /^(?:https?:|data:|\/\/)/i.test(asset.src) ? asset.src : new URL(asset.src, siteConfig.siteUrl).href;
  }
  const rssHtml = sanitizeHtml(DomUtils.getInnerHTML(rssTree), { allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]) });
  const contentFile = `posts/${createHash("sha256").update(slug).digest("hex").slice(0, 20)}.json`;
  const post: CompiledPost = {
    ...data, category: data.category || "", slug, url: `/posts/${slug}/`,
    published: data.published.toISOString(), updated: data.updated?.toISOString(),
    ...compiled, cover: data.image ? await imageAsset(data.image, path.dirname(source)) : undefined,
    rssHtml,
    contentFile, source: path.relative(root, source).replace(/\\/g, "/"),
  };
  posts.push(post);
  search.push({ title: post.title, url: post.url, text: compiled.plainText });
}
posts.sort((a, b) => b.published.localeCompare(a.published));
for (let i = 0; i < posts.length; i++) {
  const post = posts[i];
  post.nextSlug = posts[i - 1]?.slug; post.nextTitle = posts[i - 1]?.title;
  post.prevSlug = posts[i + 1]?.slug; post.prevTitle = posts[i + 1]?.title;
  await fs.writeFile(path.join(output, post.contentFile), JSON.stringify(post));
}
const projectRoot = path.join(root, "src/content/projects");
for (const source of await files(projectRoot, true)) {
  const parsed = matter(await fs.readFile(source, "utf8"));
  const data = projectFrontmatter.parse(parsed.data);
  if (data.draft && !development) continue;
  const slug = (data.slug || path.relative(projectRoot, source).replace(/\\/g, "/").replace(/\.md$/, "").toLowerCase().replace(/\s+/g, "-")).replace(/^\/+|\/+$/g, "");
  if (!slug || slug.split("/").some(part => part === "." || part === "..")) throw new Error(`Invalid project slug: ${slug}`);
  if (/^page(?:\/|$)/i.test(slug)) throw new Error(`Reserved project slug: ${slug}`);
  if (projects.some(project => project.slug === slug)) throw new Error(`Duplicate project slug: ${slug}`);
  const compiled = await compile(parsed.content, source);
  const contentFile = `projects/${createHash("sha256").update(slug).digest("hex").slice(0, 20)}.json`;
  const project: CompiledProject = {
    ...data, slug, url: `/project/${slug}/`, published: data.published.toISOString(), updated: data.updated?.toISOString(), tags: [], category: "",
    ...compiled, cover: data.image ? await imageAsset(data.image, path.dirname(source)) : undefined,
    contentFile, source: path.relative(root, source).replace(/\\/g, "/"),
  };
  projects.push(project);
  search.push({ title: project.title, url: project.url, text: compiled.plainText });
}
projects.sort((a, b) => b.published.localeCompare(a.published));
for (const project of projects) await fs.writeFile(path.join(output, project.contentFile), JSON.stringify(project));
const aboutSource = path.join(root, "src/content/spec/about.md");
const about = await compile(matter(await fs.readFile(aboutSource, "utf8")).content, aboutSource);
await fs.writeFile(path.join(output, "about.json"), JSON.stringify(about));
search.push({ title: "About Me", url: "/about/", text: about.plainText });
const index: ContentIndex = {
  posts: posts.map(({ html, headings, rssHtml, ...metadata }) => { const { plainText, ...summary } = metadata as typeof metadata & { plainText?: string }; return summary as PostSummary; }),
  projects: projects.map(({ html, headings, ...metadata }) => { const { plainText, ...summary } = metadata as typeof metadata & { plainText?: string }; return summary as ProjectSummary; }),
  about: { title: "About", contentFile: "about.json" },
  profileImage: profileConfig.avatar ? await imageAsset(profileConfig.avatar, path.join(root, "src")) : undefined,
  bannerImage: siteConfig.banner.src ? await imageAsset(siteConfig.banner.src, path.join(root, "src")) : undefined,
  routes: ["/", "/blogs/", "/archive/", "/about/", "/project/", "/research/",
    ...posts.map(post => post.url), ...projects.map(project => project.url),
    ...Array.from({ length: Math.max(0, Math.ceil(posts.length / PAGE_SIZE) - 1) }, (_, i) => `/blogs/page/${i + 2}/`),
    ...Array.from({ length: Math.max(0, Math.ceil(projects.length / PAGE_SIZE) - 1) }, (_, i) => `/project/page/${i + 2}/`)],
};
await fs.writeFile(path.join(output, "content-index.json"), JSON.stringify(index, null, 2));
await fs.writeFile(path.join(output, "code.css"), [await ec.getBaseStyles(), await ec.getThemeStyles(), ...codeStyles].join("\n"));
await fs.writeFile(path.join(root, "public/_generated/search.json"), JSON.stringify(search));
await syncLaunches({
  offline: process.argv.includes("--offline") || process.env.GITHUB_EVENT_NAME === "pull_request",
  force: process.env.GITHUB_EVENT_NAME === "schedule" || process.env.GITHUB_EVENT_NAME === "workflow_dispatch",
});
await fs.writeFile(path.join(output, "build-mode.json"), JSON.stringify({ development }));
console.log(`Content: ${posts.length} posts; ${index.routes.length} public routes; ${assets.size} local images. Drafts ${development ? "included for development" : "excluded"}.`);
