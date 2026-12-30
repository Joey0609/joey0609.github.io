import { copyFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { siteConfig } from "../src/config.ts";
import type { CompiledPost, ContentIndex } from "../src/lib/content-types.ts";
import { makeRss, makeSitemap, makeSitemapIndex } from "../src/lib/site-xml.server.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLIENT_DIR = path.join(ROOT, "build", "client");
const GENERATED_DIR = path.join(ROOT, "src", "generated");
const SITE_URL = siteConfig.siteUrl;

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

	const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /assets/\n\nSitemap: ${new URL("sitemap-index.xml", SITE_URL).href}\n`;

	await mkdir(CLIENT_DIR, { recursive: true });
	await Promise.all([
		copyFile(path.join(ROOT, "src/features/orbit/activity.json"), path.join(CLIENT_DIR, "_generated/activity.json")),
		writeFile(path.join(CLIENT_DIR, "rss.xml"), makeRss(posts, SITE_URL), "utf8"),
		writeFile(path.join(CLIENT_DIR, "sitemap-index.xml"), makeSitemapIndex(SITE_URL), "utf8"),
		writeFile(path.join(CLIENT_DIR, "sitemap-0.xml"), makeSitemap(index, SITE_URL), "utf8"),
		writeFile(path.join(CLIENT_DIR, "robots.txt"), robotsTxt, "utf8"),
		writeFile(path.join(CLIENT_DIR, ".nojekyll"), "", "utf8"),
		copyFile(notFoundPage, path.join(CLIENT_DIR, "404.html")),
	]);
}

main().catch((error: unknown) => {
	console.error("Static site artifact generation failed:", error);
	process.exitCode = 1;
});
