import { useEffect, useState, type ReactNode } from "react";
import { licenseConfig, profileConfig, siteConfig } from "../../config";
import { useI18n } from "../../i18n/LocaleProvider";
import I18nKey from "../../i18n/i18nKey";
import type { CompiledPost, CompiledProject, Heading, PostSummary } from "../../lib/content-types";
import { getCategoryUrl, getTagUrl } from "../../utils/url-utils";
import { Link, postTransitionName } from "../../ui/Link";
import { Icon } from "../../ui/Icon";
import { PostMeta } from "../../ui/PostMeta";
import { Markdown } from "../markdown/Markdown";
import { TableOfContents } from "../toc/TableOfContents";
import { toggleBookmark, useBookmarks } from "./bookmarks";
import { OrbitIcon } from "./OrbitIcon";
import { Stars } from "./Stars";
import { PaperLinks } from "./PaperLinks";

function Actions({ post, project }: { post: PostSummary; project: boolean }) {
  const { text } = useI18n();
  const saved = useBookmarks().includes(post.url);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2400);
    return () => clearTimeout(timer);
  }, [message]);
  async function share() {
    try {
      const url = new URL(post.url, siteConfig.siteUrl).href;
      if (navigator.share) {
        await navigator.share({ url, title: post.title });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage(text("链接已复制", "連結已複製", "Link copied"));
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setMessage(text("分享失败", "分享失敗", "Could not share"));
    }
  }
  return <div className="reading-actions">
    <span role="status">{message}</span>
    {project ? <Stars project={post}/> : <button type="button" aria-label={text("收藏文章", "收藏文章", "Bookmark article")} aria-pressed={saved} onClick={() => {
      try { toggleBookmark(post.url); }
      catch { setMessage(text("无法保存收藏", "無法儲存收藏", "Could not save bookmark")); }
    }}><OrbitIcon name="bookmark"/></button>}
    <button type="button" aria-label={text("分享", "分享", "Share")} onClick={share}><OrbitIcon name="share"/></button>
  </div>;
}

export function ReadingLayout({ children, headings, post }: { children: ReactNode; headings: Heading[]; post?: PostSummary }) {
  const { text } = useI18n();
  const toc = siteConfig.toc.enable && headings.length > 0;
  const paper = post?.references?.[0];
  return <div className={`orbit-reading${toc || paper ? " has-rail" : ""}`}>
    <div className="reading-column">{children}</div>
    {(toc || paper) && <aside className="reading-rail">
      {toc && <TableOfContents headings={headings}/>}
      {paper && post && <section className="reading-paper orbit-glass">
        <h2><OrbitIcon name="cap"/>{text("相关论文", "相關論文", "Related paper")}</h2>
        <a href={paper.url} target="_blank" rel="noreferrer">{paper.source === "DOI" ? post.title : paper.label}</a>
        <PaperLinks post={post}/>
      </section>}
    </aside>}
  </div>;
}

export function Reading({ post }: { post: CompiledPost | CompiledProject }) {
  const { i18n, text } = useI18n();
  const project = post.url.startsWith("/project/");
  const lang = (post.lang || siteConfig.lang).replace("_", "-");
  const jsonLd = {
    "@context": "https://schema.org",
    ...(project ? { "@type": "CreativeWork", name: post.title } : { "@type": "BlogPosting", headline: post.title, keywords: post.tags }),
    description: post.description || post.title, author: { "@type": "Person", name: profileConfig.name, url: siteConfig.siteUrl },
    datePublished: post.published.slice(0, 10), ...(post.updated ? { dateModified: post.updated.slice(0, 10) } : {}), inLanguage: lang,
  };
  return <ReadingLayout headings={post.headings} post={post}>
    <div hidden dangerouslySetInnerHTML={{ __html: `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>` }}/>
    <article className="ui-card ui-article" lang={lang}>
      <header className="reading-heading">
        <div className="reading-tools">
          <Link className="reading-kind" to={project ? "/project/" : getCategoryUrl(post.category)}><OrbitIcon name={project ? "tiles" : "pen"}/>
            {project ? text("我的项目", "我的專案", "Projects") : post.category || i18n(I18nKey.uncategorized)}
          </Link>
          <Actions post={post} project={project} key={post.url}/>
        </div>
        <h1 className="ui-article-title" style={{ viewTransitionName: postTransitionName(post.slug) }} data-pagefind-body data-pagefind-meta="title" data-pagefind-weight="10">{post.title}</h1>
        <div className="reading-byline">
          <Link to="/about/"><img src={profileConfig.avatar} width="30" height="30" alt=""/>{profileConfig.name}</Link>
          <time dateTime={post.published}>{post.published.slice(0, 10).replaceAll("-", ".")}</time>
          <span>{post.minutes} {i18n(post.minutes === 1 ? I18nKey.minuteCount : I18nKey.minutesCount)}{text("阅读", "閱讀", " read")}</span>
          <span>{post.words} {i18n(post.words === 1 ? I18nKey.wordCount : I18nKey.wordsCount)}</span>
          {post.updated && post.updated !== post.published && <time dateTime={post.updated}>{text("更新于", "更新於", "Updated")} {post.updated.slice(0, 10)}</time>}
        </div>
        {project && <PostMeta post={post} linksOnly/>}
      </header>
      <Markdown html={post.html} cover={post.showCover ? post.cover : undefined} coverAlt={post.title}/>
      {!project && post.tags.length > 0 && <div className="reading-tags">{post.tags.map(tag => <Link key={tag} to={getTagUrl(tag)}>#{tag}</Link>)}</div>}
      {!project && licenseConfig.enable && <section className="ui-license" aria-label={text("文章许可协议", "文章授權條款", "Article license")}>
        <strong>{post.title}</strong><p>{profileConfig.name} · {post.published.slice(0, 10)}</p>
        <a href={licenseConfig.url} target="_blank" rel="noreferrer">{licenseConfig.name}</a>
        <a className="ui-permalink" href={post.url}>{new URL(post.url, siteConfig.siteUrl).href}</a>
      </section>}
    </article>
    {!project && (post.nextSlug || post.prevSlug) && <nav className="ui-post-neighbors" aria-label={text("上一篇和下一篇", "上一篇與下一篇", "Adjacent articles")}>
      {post.nextSlug ? <Link to={`/posts/${post.nextSlug}/`}><Icon name="chevronLeft"/>{post.nextTitle}</Link> : <span/>}
      {post.prevSlug ? <Link to={`/posts/${post.prevSlug}/`}>{post.prevTitle}<Icon name="chevronRight"/></Link> : <span/>}
    </nav>}
  </ReadingLayout>;
}
