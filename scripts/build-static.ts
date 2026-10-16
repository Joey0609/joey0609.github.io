import { copyFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import RSS from "rss";
import { siteConfig } from "../src/config.ts";
import type { CompiledPost, ContentIndex } from "../src/lib/content-types.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLIENT_DIR = path.join(ROOT, "build", "client");
const GENERATED_DIR = path.join(ROOT, "src", "generated");
const SITE_URL = siteConfig.siteUrl;
const INVALID_XML_CHARS =
	/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g;

function escapeXml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}

function absoluteUrl(route: string): string {
	return new URL(route.replace(/^\/+/, ""), SITE_URL).href;
}

function generatedFile(contentFile: string): string {
	const filePath = path.resolve(GENERATED_DIR, contentFile);
	const relativePath = path.relative(GENERATED_DIR, filePath);
	if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
		throw new Error(`Content file escapes src/generated: ${contentFile}`);
	}
	return filePath;
}

async function readJson<T>(filePath: string): Promise<T> {
	return JSON.parse(await readFile(filePath, "utf8")) as T;
}

async function pathExists(filePath: string): Promise<boolean> {
	try {
		await stat(filePath);
		return true;
	} catch {
		return false;
	}
}

function routeSegments(route: string): string[] {
	if (!route.startsWith("/") || route.includes("?") || route.includes("#")) {
		throw new Error(`Expected a path-only route starting with /: ${route}`);
	}
	const rawSegments = route.split("/").filter(Boolean);
	return rawSegments.map((raw) => {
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
		return raw;
	});
}

async function normalizeRouteDirectories(routes: string[]): Promise<void> {
	for (const route of routes) {
		let parent = CLIENT_DIR;
		for (const rawSegment of routeSegments(route)) {
			const decodedSegment = decodeURIComponent(rawSegment);
			const encodedSegment = encodeURIComponent(decodedSegment);
			const sourceNames = [...new Set([rawSegment, encodedSegment])].filter(
				(name) => name !== decodedSegment,
			);
			const existingSources: string[] = [];
			for (const name of sourceNames) {
				if (await pathExists(path.join(parent, name))) existingSources.push(name);
			}
			if (existingSources.length > 1) {
				throw new Error(
					`Conflicting encoded route directories for ${route}: ${existingSources.join(", ")}`,
				);
			}

			const target = path.join(parent, decodedSegment);
			if (existingSources.length === 1) {
				const source = path.join(parent, existingSources[0]);
				if (await pathExists(target)) {
					throw new Error(`Refusing to overwrite route directory while decoding ${route}: ${target}`);
				}
				await rename(source, target);
			}
			parent = target;
		}
	}
}

function makeSitemap(routes: string[]): string {
	const locs = routes
		.filter((route) => route !== "/404/" && route !== "/404")
		.map((route) => `  <url><loc>${escapeXml(absoluteUrl(route))}</loc></url>`)
		.join("\n");
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locs}\n</urlset>\n`;
}

async function main(): Promise<void> {
	const indexPath = path.join(GENERATED_DIR, "content-index.json");
	const notFoundPage = path.join(CLIENT_DIR, "404", "index.html");
	const index = await readJson<ContentIndex>(indexPath);
	await normalizeRouteDirectories(index.routes);
	const notFoundStat = await import("node:fs/promises").then(({ stat }) =>
		stat(notFoundPage).catch(() => null),
	);
	if (!notFoundStat?.isFile()) {
		throw new Error(`Expected React Router 404 page at ${notFoundPage}`);
	}

	const posts: CompiledPost[] = [];
	for (const summary of index.posts) {
		if (summary.draft) continue;
		posts.push(await readJson<CompiledPost>(generatedFile(summary.contentFile)));
	}

	const feed = new RSS({
		title: siteConfig.title,
		description: siteConfig.subtitle || "No description",
		site_url: SITE_URL,
		feed_url: absoluteUrl("rss.xml"),
		language: siteConfig.lang,
		custom_namespaces: {
			content: "http://purl.org/rss/1.0/modules/content/",
		},
	});
	for (const post of posts) {
		const published = new Date(post.published);
		if (Number.isNaN(published.getTime())) {
			throw new Error(`Invalid published date for post ${post.slug}: ${post.published}`);
		}
		const cleanHtml = post.rssHtml.replace(INVALID_XML_CHARS, "");
		feed.item({
			title: post.title,
			description: (post.description || "").replace(INVALID_XML_CHARS, ""),
			url: absoluteUrl(post.url),
			date: published,
			custom_elements: [
				{ "content:encoded": { _cdata: cleanHtml } },
			],
		});
	}

	const sitemapRoutes = [...new Set(index.routes)].filter(
		(route) => route !== "/404/" && route !== "/404",
	);
	const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap><loc>${escapeXml(absoluteUrl("sitemap-0.xml"))}</loc></sitemap>\n</sitemapindex>\n`;
	const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /assets/\n\nSitemap: ${absoluteUrl("sitemap-index.xml")}\n`;

	await mkdir(CLIENT_DIR, { recursive: true });
	await Promise.all([
		writeFile(path.join(CLIENT_DIR, "rss.xml"), feed.xml({ indent: true }), "utf8"),
		writeFile(path.join(CLIENT_DIR, "sitemap-index.xml"), sitemapIndex, "utf8"),
		writeFile(path.join(CLIENT_DIR, "sitemap-0.xml"), makeSitemap(sitemapRoutes), "utf8"),
		writeFile(path.join(CLIENT_DIR, "robots.txt"), robotsTxt, "utf8"),
		writeFile(path.join(CLIENT_DIR, ".nojekyll"), "", "utf8"),
		copyFile(notFoundPage, path.join(CLIENT_DIR, "404.html")),
	]);
}

main().catch((error: unknown) => {
	console.error("Static site artifact generation failed:", error);
	process.exitCode = 1;
});
