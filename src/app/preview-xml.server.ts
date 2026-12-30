import type { MiddlewareFunction } from "react-router";
import { contentIndex, getPost } from "../lib/content.server";
import { makeRss, makeSitemap, makeSitemapIndex } from "../lib/site-xml.server";

// 预览时按请求生成，站点地图和订阅里的链接留在当前开发站。
export const previewSiteXml: MiddlewareFunction<Response> = ({ request }, next) => {
  if (request.method !== "GET" && request.method !== "HEAD") return next();
  const url = new URL(request.url);
  const baseUrl = `${url.origin}/`;
  const xml = (body: string) => new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
  switch (url.pathname) {
    case "/sitemap-index.xml":
      return xml(makeSitemapIndex(baseUrl));
    case "/sitemap-0.xml":
      return xml(makeSitemap(contentIndex, baseUrl));
    case "/rss.xml": {
      const posts = contentIndex.posts.filter(post => !post.draft).map(post => getPost(post.slug)!);
      return xml(makeRss(posts, baseUrl));
    }
    default:
      return next();
  }
};
