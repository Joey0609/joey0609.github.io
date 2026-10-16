import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { getPost } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";
import { profileConfig, siteConfig, licenseConfig } from "../../config";
import { PostMeta } from "../../ui/PostMeta";
import { Markdown } from "../../features/markdown/Markdown";
import { TableOfContents } from "../../features/toc/TableOfContents";
import { postTransitionName } from "../../ui/Link";
import { Icon } from "../../ui/Icon";
import I18nKey from "../../i18n/i18nKey";
import { useI18n } from "../../i18n/LocaleProvider";

export function loader({ params }: LoaderFunctionArgs) {
  const post = getPost(params["*"] || "");
  if (!post) throw new Response("Not found", { status: 404 });
  return { post };
}
export const meta: MetaFunction<typeof loader> = ({ loaderData }) => loaderData ? pageMeta(loaderData.post.title, loaderData.post.description, loaderData.post.url, true) : pageMeta("Not found");
export default function PostPage() {
  const { i18n, text } = useI18n();
  const { post } = useLoaderData<typeof loader>();
  const jsonLd = { "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: post.description || post.title, keywords: post.tags, author: { "@type": "Person", name: profileConfig.name, url: siteConfig.siteUrl }, datePublished: post.published.slice(0, 10), ...(post.updated ? { dateModified: post.updated.slice(0, 10) } : {}), inLanguage: (post.lang || siteConfig.lang).replace("_", "-") };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /><article className="ui-card ui-article" lang={(post.lang || siteConfig.lang).replace("_", "-")}><p className="ui-reading-time">{post.words} {i18n(post.words === 1 ? I18nKey.wordCount : I18nKey.wordsCount)} <span aria-hidden="true"> · </span> {post.minutes} {i18n(post.minutes === 1 ? I18nKey.minuteCount : I18nKey.minutesCount)}</p><h1 className="ui-article-title" style={{ viewTransitionName: postTransitionName(post.slug) }} data-pagefind-body data-pagefind-meta="title" data-pagefind-weight="10">{post.title}</h1><PostMeta post={post} /><Markdown html={post.html} cover={post.showCover ? post.cover : undefined} coverAlt={post.title} />{licenseConfig.enable && <section className="ui-license" aria-label={text("文章许可协议", "文章授權條款", "Article license")}><strong>{post.title}</strong><p>{profileConfig.name} · {post.published.slice(0, 10)}</p><a href={licenseConfig.url} target="_blank" rel="noopener noreferrer">{licenseConfig.name}</a><a className="ui-permalink" href={post.url}>{new URL(post.url, siteConfig.siteUrl).href}</a></section>}</article><nav className="ui-post-neighbors" aria-label={text("上一篇和下一篇", "上一篇與下一篇", "Adjacent articles")}>{post.nextSlug ? <Link viewTransition to={`/posts/${post.nextSlug}/`}><span className="inline-flex items-center gap-2"><Icon name="chevronLeft" />{post.nextTitle}</span></Link> : <span />}{post.prevSlug ? <Link viewTransition to={`/posts/${post.prevSlug}/`}><span className="inline-flex items-center gap-2">{post.prevTitle}<Icon name="chevronRight" /></span></Link> : <span />}</nav><TableOfContents headings={post.headings} /></>;
}
