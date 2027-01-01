import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "htmlparser2";
import matter from "gray-matter";
import { siteConfig } from "../src/config";
import { PAGE_SIZE } from "../src/constants/constants";
import activityData from "../src/features/orbit/activity.json";
import { isActivity } from "../src/features/orbit/activityData";
import { canCountDown, isLaunchFeed, isLaunchHistory, launchFeedPath, photoFile } from "../src/features/orbit/launchData";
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

function hasClass(node: DomNode, name: string): boolean {
	return node.attribs?.class?.split(/\s+/).includes(name) ?? false;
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

async function verifyLaunches(): Promise<void> {
	const dir = path.join(CLIENT_DIR, launchFeedPath);
	const feed = await readJson<unknown>(path.join(dir, "upcoming.json"));
	const history = await readJson<unknown>(path.join(dir, "history.json"));
	if (!isLaunchFeed(feed)) throw new Error("Invalid launch schedule");
	if (!isLaunchHistory(history)) throw new Error("Invalid launch archive");
	const ids = new Set(history.launches.map(l => l.id));
	assert(feed.launches.every(l => !ids.has(l.id)), "Duplicate launch across schedule and history");
	const queue = new Set(feed.launches.filter(canCountDown).slice(0, 10));
	assert(feed.launches.every(l => !l.image || queue.has(l)), "Unexpected photo outside the countdown queue");
	const photos = new Set(feed.launches.flatMap(({ image }) => image?.file ? [image.file] : []));
	const files = (await readdir(dir)).filter(name => photoFile.test(name));
	assert(files.length === photos.size, "Missing or unused launch photos");
	for (const file of photos) {
		const bytes = await readFile(path.join(dir, file));
		assert(createHash("sha256").update(bytes).digest("hex") + ".webp" === file, `Corrupt launch photo: ${file}`);
		checkedResourceCount++;
	}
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
		const links = nodes.filter(node => node.name === "a");
		const tools = nodes.find(node => hasClass(node, "orbit-tools"));
		const buttons = descendants(tools?.children ?? [], node => node.name === "button");
		assert(buttons.length === 4 && hasClass(buttons[0], "sky-toggle") &&
			buttons[1].attribs?.["aria-controls"] === "language-menu" && hasClass(buttons[2], "ui-search-mobile-button") &&
			buttons[3].attribs?.["aria-controls"] === "site-preferences",
			`${route}: expected theme, language, search and more buttons in the shared header`);
		const footer = nodes.find(node => hasClass(node, "orbit-footer"));
		const footerLinks = descendants(footer?.children ?? [], node => node.name === "a").map(node => node.attribs?.href);
		assert(footerLinks.join(" ") === "/archive/ /rss.xml /sitemap-index.xml",
			`${route}: expected only archive, RSS and sitemap links in the shared footer`);
		if (route === "/about/") assert(searchBody, "About page must be included in the search index");
		if (route === "/" || route === "/project/") {
			const nav = nodes.find(node => node.name === "nav" && hasClass(node, "orbit-nav"));
			const entries = descendants(nav?.children ?? [], node => node.name === "a");
			assert(entries[0]?.attribs?.href === "/" && entries[1]?.attribs?.href === "/project/",
				`${route}: expected separate Home and Projects links at the start of the navigation`);
			const current = entries.filter(node => node.attribs?.["aria-current"] === "page");
			assert(current.length === 1 && current[0].attribs?.href === route, `${route}: incorrect current navigation link`);
		}
		if (route === "/") {
			assert(!searchBody, "Home scene must not be included in the search index");
			const main = nodes.find(node => node.name === "main");
			assert(main?.children?.find(node => node.name)?.attribs?.id === "home-content", "Home must start with the welcome board");
			const board = nodes.find(node => hasClass(node, "orbit-board"));
			const activity = nodes.filter(node => hasClass(node, "orbit-activity"));
			assert(activity.length === 1 && board?.children?.includes(activity[0]), "Expected one GitHub contribution chart on the welcome board");
			assert(board?.children?.some(node => hasClass(node, "launch-calendar")), "Missing launch calendar");
			const pilot = nodes.find(node => node.name === "button" && hasClass(node, "orbit-pilot"));
			assert(pilot?.attribs?.["aria-label"] && !nodes.some(node => hasClass(node, "pilot-ignition")),
				"Expected an accessible rocket cat without a separate ignition button");
			await verifyLaunches();
			const feed = await readJson<unknown>(path.join(CLIENT_DIR, "_generated/activity.json"));
			assert(isActivity(feed) && JSON.stringify(feed) === JSON.stringify(activityData), "Invalid or stale GitHub activity feed");
			const dots = nodes.filter(node => hasClass(node, "activity-dot"));
			const info = nodes.find(node => hasClass(node, "activity-info"));
			const total = descendants(info?.children ?? [], node => node.name === "b")[0];
			assert(dots.length === activityData.counts.length && dots.map(dot => dot.attribs?.["data-level"]).join("") === activityData.levels,
				"Prerendered contribution chart differs from the calendar");
			assert(total && Number(textContent(total)) === activityData.counts.reduce((sum, n) => sum + n, 0), "Incorrect GitHub contribution total");
			assert(!nodes.some(node => hasClass(node, "feature-auto")), "Unexpected pause button on the featured card");
			const player = board?.children?.find(node => hasClass(node, "orbit-music"));
			const controls = descendants(player?.children ?? [], node => node.name === "button" || node.name === "input");
			const audio = player?.children?.find(node => node.name === "audio")?.attribs;
			assert(audio?.["data-src"] === "/orbit/canon.m4a" && !audio.src && audio.preload === "none" && !("autoplay" in audio),
				"Home must load Canon on demand without autoplay");
			assert(controls.some(node => node.name === "button" && node.attribs?.["aria-label"]) &&
				controls.some(node => node.attribs?.type === "range" && node.attribs["aria-label"]),
				"Expected accessible playback and seek controls");
			if (audio?.["data-src"]) await checkLocalResource(audio["data-src"], route);
			const latest = links.find(node => node.attribs?.["data-latest-post"] !== undefined);
			const first = publicPosts[0];
			assert(first ? latest?.attribs?.href === first.url && textContent(latest).includes(first.title) : !latest,
				"Home does not link to the newest published Markdown article");
			const featured = index.projects.filter(p => p.featured && !p.draft)
				.sort((a, b) => a.featured!.order - b.featured!.order).slice(0, 3).map(p => p.url);
			const cards = links.filter(node => node.attribs?.["data-featured-project"]).map(node => node.attribs?.href);
			assert(JSON.stringify(cards) === JSON.stringify(featured), "Featured project links differ from project frontmatter");
		}
		if (route === "/archive/") {
			const archived = new Set(links.map(link => link.attribs?.href));
			for (const post of publicPosts) assert(archived.has(post.url), `Missing article in archive: ${post.url}`);
		}
		const listing = /^\/(blogs|project)(?:\/page\/(\d+))?\/$/.exec(route);
		if (listing || route === "/research/") {
			const offset = (Number(listing?.[2] || 1) - 1) * PAGE_SIZE;
			const entries = listing?.[1] === "project" ? index.projects : publicPosts;
			const expected = listing ? entries.slice(offset, offset + PAGE_SIZE)
				: publicPosts.filter(p => /^research$/i.test(p.category.trim()) || p.references?.length);
			const cards = nodes.filter(node => node.name === "article" && node.attribs?.["data-content-slug"]);
			assert(cards.length === expected.length, `${route}: wrong number of entries`);
			for (const [position, post] of expected.entries()) {
				const cardLinks = descendants(cards[position]?.children || [], node => node.name === "a");
				assert(cardLinks.some(node => node.attribs?.href === post.url && textContent(node) === post.title),
					`${route}: missing or misordered card for ${post.url}`);
			}
		}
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
	const fallback = await readJson<{ url: string; title: string }[]>(path.join(CLIENT_DIR, "_generated/search.json"));
	const indexed = new Map(fallback.map(entry => [entry.url, entry.title]));
	for (const entry of [...publicPosts, ...index.projects]) {
		assert(indexed.get(entry.url) === entry.title, `Missing fallback search entry: ${entry.url}`);
	}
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
			nodes.some((node) => hasClass(node, "custom-md")),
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
			.map((node) => textContent(node).trim());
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
	if (await exists(sitemapIndexFile)) {
		const sitemapIndex = parseDocument(await readFile(sitemapIndexFile, "utf8"), { xmlMode: true });
		const locs = descendants(sitemapIndex.children as DomNode[], (node) => node.name === "loc");
		assert(locs.length === 1 && textContent(locs[0]).trim() === absoluteRoute("sitemap-0.xml"),
			"Sitemap index must point to the public sitemap-0.xml");
	}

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
