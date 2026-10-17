import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "htmlparser2";
import matter from "gray-matter";
import { siteConfig } from "../src/config";
import type { ContentIndex } from "../src/lib/content-types.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLIENT_DIR = path.join(ROOT, "build", "client");
const INDEX_FILE = path.join(ROOT, "src", "generated", "content-index.json");
const SITE_URL = siteConfig.siteUrl;

type DomNode = {
	type: string;
	name?: string;
	data?: string;
	attribs?: Record<string, string>;
	children?: DomNode[];
};

const failures: string[] = [];
let checkedRouteCount = 0;
let checkedPostCount = 0;
let checkedResourceCount = 0;

function assert(condition: unknown, message: string): void {
	if (!condition) failures.push(message);
}

async function readJson<T>(filePath: string): Promise<T> {
	return JSON.parse(await readFile(filePath, "utf8")) as T;
}

async function exists(filePath: string): Promise<boolean> {
	try {
		return (await stat(filePath)).isFile();
	} catch {
		return false;
	}
}

function descendants(nodes: DomNode[], predicate: (node: DomNode) => boolean): DomNode[] {
	const found: DomNode[] = [];
	for (const node of nodes) {
		if (predicate(node)) found.push(node);
		if (node.children) found.push(...descendants(node.children, predicate));
	}
	return found;
}

function textContent(node: DomNode): string {
	if (node.type === "text") return node.data ?? "";
	return (node.children ?? []).map(textContent).join("");
}

function routeDirectory(route: string): string {
	if (!route.startsWith("/") || route.includes("?") || route.includes("#")) {
		throw new Error(`Expected a path-only route starting with /: ${route}`);
	}
	const segments = route
		.split("/")
		.filter(Boolean)
		.map((raw) => {
			let decoded: string;
			try {
				decoded = decodeURIComponent(raw);
			} catch {
				throw new Error(`Invalid percent encoding in route: ${route}`);
			}
			if (
				decoded === "." ||
				decoded === ".." ||
				decoded.includes("/") ||
				decoded.includes("\\") ||
				/[<>:"|?*\x00-\x1F]/.test(decoded) ||
				/[. ]$/.test(decoded) ||
				/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(decoded)
			) {
				throw new Error(`Unsafe route segment in ${route}: ${raw}`);
			}
			return decoded;
		});
	const directory = path.resolve(CLIENT_DIR, ...segments);
	const relative = path.relative(CLIENT_DIR, directory);
	if (relative.startsWith("..") || path.isAbsolute(relative)) {
		throw new Error(`Route escapes build/client: ${route}`);
	}
	return directory;
}

function absoluteRoute(route: string): string {
	return new URL(route.replace(/^\/+/, ""), SITE_URL).href;
}

function isStaticLink(node: DomNode): boolean {
	if (node.name !== "link") return false;
	const rel = (node.attribs?.rel ?? "").toLowerCase().split(/\s+/);
	return rel.some((value) =>
		["stylesheet", "icon", "apple-touch-icon", "manifest", "preload", "modulepreload"].includes(value),
	);
}

async function checkLocalResource(rawUrl: string, pageLabel: string): Promise<void> {
	const value = rawUrl.trim();
	if (
		!value.startsWith("/") ||
		value.startsWith("//") ||
		value.startsWith("#") ||
		/^(?:https?:|mailto:|data:|blob:|javascript:)/i.test(value)
	) {
		return;
	}
	const pathPart = value.split(/[?#]/, 1)[0];
	let decoded: string;
	try {
		decoded = decodeURIComponent(pathPart);
	} catch {
		failures.push(`${pageLabel}: invalid percent encoding in resource URL ${value}`);
		return;
	}
	const target = path.resolve(CLIENT_DIR, `.${decoded}`);
	const relative = path.relative(CLIENT_DIR, target);
	if (relative.startsWith("..") || path.isAbsolute(relative)) {
		failures.push(`${pageLabel}: resource escapes build/client: ${value}`);
		return;
	}
	checkedResourceCount++;
	assert(await exists(target), `${pageLabel}: missing local resource ${value}`);
}

async function main(): Promise<void> {
	const index = await readJson<ContentIndex>(INDEX_FILE);
	const publicPosts = index.posts.filter((post) => !post.draft);
	assert(
		index.posts.every((post) => !post.draft && !post.source.toLowerCase().includes("/guide/")),
		"Content index includes a draft or guide post",
	);
	assert(
		!index.routes.some((route) => /(?:^|\/)guide(?:\/|$)/i.test(route)),
		"Content index routes include a guide page",
	);
	for (const post of index.posts) {
		const sourceFile = path.resolve(ROOT, post.source);
		assert(await exists(sourceFile), `${post.slug}: source Frontmatter file is missing (${post.source})`);
		if (!(await exists(sourceFile))) continue;
		const frontmatter = matter(await readFile(sourceFile, "utf8")).data;
		assert(frontmatter.title === post.title, `${post.slug}: index title differs from source Frontmatter`);
		const sourcePublished = frontmatter.published instanceof Date
			? frontmatter.published.toISOString().slice(0, 10)
			: String(frontmatter.published ?? "").slice(0, 10);
		assert(
			sourcePublished === post.published.slice(0, 10),
			`${post.slug}: index published date differs from source Frontmatter`,
		);
	}
	for (const route of index.routes) {
		const routeDir = routeDirectory(route);
		const htmlFile = path.join(routeDir, "index.html");
		const dataFile = path.join(routeDir, "_.data");
		assert(await exists(htmlFile), `${route}: missing index.html`);
		assert(await exists(dataFile), `${route}: missing _.data`);
		if (!(await exists(htmlFile))) continue;

		checkedRouteCount++;
		const document = parseDocument(await readFile(htmlFile, "utf8"));
		const nodes = descendants(document.children as DomNode[], () => true);
    const searchBody = nodes.some(node => node.attribs && Object.hasOwn(node.attribs, "data-pagefind-body"));
    if (route === "/") assert(searchBody, "Home About page must be included in the search index");
    if (route === "/about/") assert(!searchBody, "Legacy /about/ page must not duplicate the home page in the search index");
		const title = nodes.find((node) => node.name === "title");
		assert(Boolean(title && textContent(title).trim()), `${route}: missing non-empty HTML title`);
		const description = nodes.find(
			(node) =>
				node.name === "meta" &&
				node.attribs?.name?.toLowerCase() === "description" &&
				Boolean(node.attribs?.content?.trim()),
		);
		assert(Boolean(description), `${route}: missing non-empty meta description`);

		for (const node of nodes) {
			if (node.name === "img" && node.attribs?.src) {
				await checkLocalResource(node.attribs.src, route);
			}
			if (node.name === "script" && node.attribs?.src) {
				await checkLocalResource(node.attribs.src, route);
			}
			if (isStaticLink(node) && node.attribs?.href) {
				await checkLocalResource(node.attribs.href, route);
			}
		}
	}

	const routeSet = new Set(index.routes);
	for (const post of publicPosts) {
		checkedPostCount++;
		assert(routeSet.has(post.url), `${post.url}: post URL is missing from content index routes`);
		const pageFile = path.join(routeDirectory(post.url), "index.html");
		if (!(await exists(pageFile))) continue;
		const document = parseDocument(await readFile(pageFile, "utf8"));
		const nodes = descendants(document.children as DomNode[], () => true);
const articleTitle = nodes.find(
			(node) =>
				node.name === "h1" &&
				(node.attribs?.class ?? "").split(/\s+/).includes("ui-article-title"),
		);
		assert(
			Boolean(articleTitle && textContent(articleTitle).trim() === post.title),
			`${post.url}: h1.ui-article-title does not match source title`,
		);
		assert(
			nodes.some((node) => node.attribs?.class?.split(/\s+/).includes("custom-md")),
			`${post.url}: missing .custom-md article body`,
		);

		const jsonLdScripts = nodes.filter(
			(node) => node.name === "script" && node.attribs?.type === "application/ld+json",
		);
		let articleJsonLd: Record<string, unknown> | undefined;
		for (const script of jsonLdScripts) {
			try {
				const parsed = JSON.parse(textContent(script)) as Record<string, unknown>;
				if (parsed["@type"] === "BlogPosting") articleJsonLd = parsed;
			} catch {
				// Invalid JSON-LD is reported as a missing/invalid BlogPosting assertion below.
			}
		}
		assert(Boolean(articleJsonLd), `${post.url}: missing valid BlogPosting JSON-LD`);
		assert(
			articleJsonLd?.headline === post.title,
			`${post.url}: BlogPosting headline does not match source title`,
		);
		const published = String(articleJsonLd?.datePublished ?? "");
		assert(
			published.slice(0, 10) === post.published.slice(0, 10),
			`${post.url}: BlogPosting datePublished does not match source published date`,
		);
	}

	const rssFile = path.join(CLIENT_DIR, "rss.xml");
	assert(await exists(rssFile), "Missing rss.xml");
	if (await exists(rssFile)) {
		const rss = parseDocument(await readFile(rssFile, "utf8"), { xmlMode: true });
		const itemCount = descendants(rss.children as DomNode[], (node) => node.name === "item").length;
		assert(itemCount === publicPosts.length, `RSS item count ${itemCount} != published post count ${publicPosts.length}`);
	}

	const sitemapFile = path.join(CLIENT_DIR, "sitemap-0.xml");
	assert(await exists(sitemapFile), "Missing sitemap-0.xml");
	if (await exists(sitemapFile)) {
		const sitemap = parseDocument(await readFile(sitemapFile, "utf8"), { xmlMode: true });
		const sitemapLocs = descendants(sitemap.children as DomNode[], (node) => node.name === "loc")
			.map((node) => textContent(node).trim())
			.filter((loc) => !loc.endsWith("/404/") && !loc.endsWith("/404"));
		const expectedLocs = index.routes
			.filter((route) => route !== "/404" && route !== "/404/")
			.map(absoluteRoute);
		assert(
			JSON.stringify([...sitemapLocs].sort()) === JSON.stringify([...expectedLocs].sort()),
			"Sitemap URLs do not match content index routes (excluding /404/)",
		);
	}

	const sitemapIndexFile = path.join(CLIENT_DIR, "sitemap-index.xml");
	assert(await exists(sitemapIndexFile), "Missing sitemap-index.xml");
	const pagefindFile = path.join(CLIENT_DIR, "pagefind", "pagefind-entry.json");
	assert(await exists(pagefindFile), "Missing Pagefind pagefind-entry.json");
	if (await exists(pagefindFile)) {
		const pagefind = await readJson<{
			languages?: Record<string, { page_count?: number }>;
		}>(pagefindFile);
		const pageCount = Object.values(pagefind.languages ?? {}).reduce(
			(total, language) => total + (language.page_count ?? 0),
			0,
		);
		assert(
			pageCount === publicPosts.length + index.projects.length + 1,
			`Pagefind page_count ${pageCount} != published posts + projects + about (${publicPosts.length + index.projects.length + 1})`,
		);
	}

	assert(await exists(path.join(CLIENT_DIR, "404.html")), "Missing 404.html");
	assert(await exists(path.join(CLIENT_DIR, ".nojekyll")), "Missing .nojekyll");

	console.log(
		`Static artifact coverage: ${checkedRouteCount}/${index.routes.length} routes, ` +
			`${checkedPostCount} posts, ${checkedResourceCount} local resources, ` +
			`RSS ${publicPosts.length}, Pagefind expected ${publicPosts.length + index.projects.length + 1} pages. ` +
			"These checks cover generated files only; interactive behavior was not tested.",
	);
	if (failures.length > 0) {
		console.error(`Static artifact verification failed (${failures.length}):`);
		for (const failure of failures) console.error(`- ${failure}`);
		process.exitCode = 1;
	} else {
		console.log("Static artifact verification passed.");
	}
}

main().catch((error: unknown) => {
	console.error("Static artifact verification could not complete:", error);
	process.exitCode = 1;
});
