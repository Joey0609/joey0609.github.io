import RSS from "rss";
import { siteConfig } from "../config";
import type { CompiledPost, ContentIndex } from "./content-types";

const INVALID_XML_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g;

function absoluteUrl(route: string, baseUrl: string): string {
  return new URL(route.replace(/^\/+/, ""), baseUrl).href;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function makeSitemapIndex(baseUrl: string): string {
  const loc = escapeXml(absoluteUrl("sitemap-0.xml", baseUrl));
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${loc}</loc></sitemap>
</sitemapindex>\n`;
}

export function makeSitemap(index: ContentIndex, baseUrl: string): string {
  const routes = new Set(index.routes);
  routes.delete("/404");
  routes.delete("/404/");
  for (const entry of [...index.posts, ...index.projects]) {
    if (entry.draft) routes.delete(entry.url);
  }
  const locs = [...routes]
    .map(route => `  <url><loc>${escapeXml(absoluteUrl(route, baseUrl))}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locs}
</urlset>\n`;
}

export function makeRss(posts: CompiledPost[], baseUrl: string): string {
  const feed = new RSS({
    title: siteConfig.title,
    description: siteConfig.subtitle || "No description",
    site_url: baseUrl,
    feed_url: absoluteUrl("rss.xml", baseUrl),
    language: siteConfig.lang,
    custom_namespaces: { content: "http://purl.org/rss/1.0/modules/content/" },
  });
  for (const post of posts) {
    const published = new Date(post.published);
    if (Number.isNaN(published.getTime())) {
      throw new Error(`Invalid published date for post ${post.slug}: ${post.published}`);
    }
    feed.item({
      title: post.title,
      description: (post.description || "").replace(INVALID_XML_CHARS, ""),
      url: absoluteUrl(post.url, baseUrl),
      date: published,
      custom_elements: [{ "content:encoded": { _cdata: post.rssHtml.replace(INVALID_XML_CHARS, "") } }],
    });
  }
  return feed.xml({ indent: true });
}
