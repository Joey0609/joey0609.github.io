import { siteConfig, profileConfig } from "../config";

export function pageMeta(title?: string, description?: string, path = "/", article = false) {
  const fullTitle = title ? `${title} - ${siteConfig.title}` : `${siteConfig.title} - ${siteConfig.subtitle}`;
  const summary = description || fullTitle;
  const url = new URL(path, siteConfig.siteUrl).href;
  return [
    { title: fullTitle }, { name: "description", content: summary }, { name: "author", content: profileConfig.name },
    { property: "og:site_name", content: siteConfig.title }, { property: "og:title", content: fullTitle },
    { property: "og:description", content: summary }, { property: "og:type", content: article ? "article" : "website" },
    { property: "og:url", content: url }, { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle }, { name: "twitter:description", content: summary }, { name: "twitter:url", content: url },
    { tagName: "link" as const, rel: "canonical", href: url },
  ];
}
