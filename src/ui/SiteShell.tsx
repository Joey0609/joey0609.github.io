import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigation } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { Link } from "./Link";
import { siteConfig, profileConfig } from "../config";
import { Search } from "../features/search/Search";
import { useOrbitMotion } from "../features/orbit/MotionPreference";
import { Navigation, SiteTools } from "../features/orbit/Navigation";
import type { ContentIndex } from "../lib/content-types";
import { getCategoryUrl, getTagUrl } from "../utils/url-utils";
import I18nKey from "../i18n/i18nKey";
import { useI18n } from "../i18n/LocaleProvider";
import { Icon } from "./Icon";

function BlogSidebar({ posts }: Pick<ContentIndex, "posts">) {
  const { i18n, text } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const { categories, tags } = useMemo(() => {
    const counts = (values: string[]) => {
      const result = new Map<string, number>();
      for (const value of values) result.set(value, (result.get(value) || 0) + 1);
      return [...result].sort(([a], [b]) => a.localeCompare(b, "en"));
    };
    return { categories: counts(posts.map(post => post.category.trim())), tags: counts(posts.flatMap(post => post.tags)) };
  }, [posts]);
  return <aside className="ui-sidebar" aria-label={text("博客分类", "部落格分類", "Browse posts")}>
    <section className="ui-card ui-widget">
      <h2>{i18n(I18nKey.categories)}</h2>
      <ul className="ui-categories">
        <li><Link to="/archive/">{i18n(I18nKey.archive)}<span>{posts.length}</span></Link></li>
        {categories.map(([name, count]) => <li key={name}><Link to={getCategoryUrl(name)}>{name || i18n(I18nKey.uncategorized)}<span>{count}</span></Link></li>)}
      </ul>
    </section>
    {tags.length > 0 && <section className="ui-card ui-widget">
      <h2>{i18n(I18nKey.tags)}</h2>
      <motion.div layout="size" className="ui-tags" id="post-tags">
        {tags.slice(0, expanded ? tags.length : 12).map(([name, count]) => <Link key={name} to={getTagUrl(name)} title={`${count} ${i18n(I18nKey.postsCount)}`}>{name}</Link>)}
      </motion.div>
      {tags.length > 12 && <button className="ui-text-button" type="button" aria-controls="post-tags" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? text("收起", "收起", "Less") : i18n(I18nKey.more)}</button>}
    </section>}
  </aside>;
}

export function SiteShell({ index, year, children }: { index: ContentIndex; year: number; children: ReactNode }) {
  const { text } = useI18n();
  const { pathname } = useLocation();
  const home = pathname === "/";
  const sidebar = /^\/(?:blogs|archive)(?:\/|$)/.test(pathname);
  const navigation = useNavigation();
  const { reduced } = useOrbitMotion();
  const [backVisible, setBackVisible] = useState(false);
  const header = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const works = home ? document.getElementById("works") : null;
    let frame = 0;
    let worksOffset = 0;
    let width = window.innerWidth;
    function measure() {
      frame = 0;
      // 手机横竖屏切换会改变首屏高度，浏览作品时保持相对位置。
      if (works) {
        if (width !== window.innerWidth && worksOffset <= 1) {
          window.scrollBy({ top: works.getBoundingClientRect().top - worksOffset, behavior: "instant" });
        }
        width = window.innerWidth;
        worksOffset = works.getBoundingClientRect().top;
      }
      const y = window.scrollY;
      setBackVisible(!home && y > window.innerHeight * .45);
      header.current?.toggleAttribute("data-compact", y > 44);
    }
    const update = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      cancelAnimationFrame(frame);
    };
  }, [home]);

  return <div className={`ui-site orbit-site${home ? " ui-is-home" : ""}`}>
    <div className="orbit-sky" aria-hidden="true" />
    <a className="ui-skip-link" href={home ? "#home-content" : "#main-content"}>{text("跳至正文", "跳至正文", "Skip to content")}</a>
    <motion.header className="ui-header orbit-header" ref={header} layoutRoot layoutScroll>
      <Link to="/" className="ui-brand" aria-label={`${profileConfig.name} · ${text("首页", "首頁", "Home")}`}>
        <img className="brand-night" src="/orbit/sky-orbit.svg" width="48" height="48" alt=""/>
        <img className="brand-day" src="/orbit/sky-orbit-day.svg" width="48" height="48" alt=""/>
        <span>{profileConfig.name}</span>
      </Link>
      <Navigation />
      <SiteTools><Search /></SiteTools>
    </motion.header>
    {!home && siteConfig.banner.enable && <div className="ui-banner"><img src={index.bannerImage?.src || siteConfig.banner.src} alt="" style={{ objectPosition: siteConfig.banner.position || "center" }} />{siteConfig.banner.credit.enable && <a href={siteConfig.banner.credit.url || undefined} target="_blank" rel="noopener noreferrer">© {siteConfig.banner.credit.text}</a>}</div>}
    <div className={`orbit-layout${sidebar ? " with-sidebar" : ""}`}>
      <main id="main-content" className={`ui-main${home ? " ui-home-main" : ""}`} aria-busy={navigation.state !== "idle"} tabIndex={-1}>{children}</main>
      {sidebar && <BlogSidebar posts={index.posts} />}
    </div>
    <footer className="ui-footer orbit-footer">
      <span>© {year} {profileConfig.name}</span>
      <Link to="/archive/">{text("归档", "歸檔", "Archive")}</Link>
      <a href="/rss.xml">RSS</a>
      <a href="/sitemap-index.xml">{text("站点地图", "網站地圖", "Sitemap")}</a>
    </footer>
    <AnimatePresence>{backVisible && <motion.button type="button" className="ui-back-to-top ui-icon-button" aria-label={text("返回顶部", "返回頂端", "Back to top")} initial={{ opacity: 0, scale: .7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .7 }} whileTap={{ scale: .94 }} onClick={() => window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" })}><Icon name="arrow" size={26}/></motion.button>}</AnimatePresence>
  </div>;
}
