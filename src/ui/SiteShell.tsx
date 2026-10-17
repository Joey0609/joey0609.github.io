import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigation } from "react-router";
import { Link } from "./Link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { siteConfig, navBarConfig, profileConfig } from "../config";
import { ThemeControls } from "../features/theme/ThemeControls";
import { Search } from "../features/search/Search";
import type { ContentIndex } from "../lib/content-types";
import { getCategoryUrl, getTagUrl } from "../utils/url-utils";
import I18nKey from "../i18n/i18nKey";
import { useI18n, LanguageControl } from "../i18n/LocaleProvider";
import { Icon } from "./Icon";

export function SiteShell({ index, children }: { index: ContentIndex; children: ReactNode }) {
  const { i18n, text } = useI18n();
  const location = useLocation();
  const homePage = location.pathname === "/";
  const projectPage = /^\/project(?:\/|$)/.test(location.pathname);
  const navigation = useNavigation();
  const reduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [backVisible, setBackVisible] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuLinks = navBarConfig.links.map(link => typeof link === "number" ? [
    { name: i18n(I18nKey.home), url: "/" },
    { name: i18n(I18nKey.archive), url: "/archive/" },
    { name: i18n(I18nKey.about), url: "/about/" },
    { name: text("项目", "專案", "Projects"), url: "/project/" },
    { name: text("博客", "部落格", "Blogs"), url: "/blogs/" },
  ][link] : link).filter(Boolean);
  const { categories, tags } = useMemo(() => {
    const categoryMap = new Map<string, number>();
    const tagMap = new Map<string, number>();
    for (const post of index.posts) {
      const category = post.category?.trim() || "";
      categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
      for (const tag of post.tags) tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
    }
    const compare = (a: [string, number], b: [string, number]) => a[0].toLowerCase().localeCompare(b[0].toLowerCase());
    return { categories: [...categoryMap].sort(compare), tags: [...tagMap].sort(compare) };
  }, [index.posts, i18n]);
  useEffect(() => { setMenuOpen(false); }, [location.pathname, location.search]);
  useEffect(() => {
    const scroll = () => setBackVisible(window.scrollY > window.innerHeight * 0.35);
    window.addEventListener("scroll", scroll, { passive: true }); scroll();
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !navRef.current?.contains(event.target)) setMenuOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); } };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [menuOpen]);
  const navItems = menuLinks.map(link => link && ("external" in link && link.external ? <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.name}<Icon name="external" size={13} /></a> : <NavLink key={link.url} viewTransition={!homePage && link.url !== "/" && !projectPage && !/^\/project(?:\/|$)/.test(link.url)} to={link.url} end={link.url === "/"}>{link.name}</NavLink>));
  return <div className={`ui-site ${siteConfig.banner.enable ? "ui-has-banner" : ""} ${homePage ? "ui-is-home" : ""}`}>
    <a className="ui-skip-link" href="#main-content">{text("跳至正文", "跳至正文", "Skip to content")}</a>
    <header className="ui-header" ref={navRef}>
      <Link to="/" className="ui-brand" aria-label={`${siteConfig.title} home`}><Icon name="home" size={28} /><span>{siteConfig.title}</span></Link>
      <nav className="ui-desktop-nav" aria-label={text("主导航", "主導覽", "Main navigation")}>{navItems}</nav>
      <div className="ui-header-actions"><Search /><ThemeControls /><LanguageControl /><motion.button ref={menuButton} type="button" tabIndex={0} className="ui-icon-button ui-menu-toggle" aria-label={text("菜单", "選單", "Menu")} aria-controls="mobile-navigation" aria-expanded={menuOpen} whileTap={reduced ? undefined : { scale: 0.94 }} onClick={() => setMenuOpen(value => !value)}><Icon name="menu" /></motion.button></div>
      <AnimatePresence>{menuOpen && <motion.nav id="mobile-navigation" className="ui-mobile-nav ui-popover" aria-label={text("移动端导航", "行動版導覽", "Mobile navigation")} initial={reduced ? false : { scale: 0.96, y: -8 }} animate={{ scale: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { scale: 0.96, y: -8, opacity: 0 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30 }}>{navItems}</motion.nav>}</AnimatePresence>
      {navigation.state !== "idle" && <div className="ui-navigation-progress" aria-label={text("正在加载页面", "正在載入頁面", "Loading page")} />}
    </header>
    {siteConfig.banner.enable && <div className="ui-banner"><img src={index.bannerImage?.src || siteConfig.banner.src} alt="" style={{ objectPosition: siteConfig.banner.position || "center" }} />{siteConfig.banner.credit.enable && <a href={siteConfig.banner.credit.url || undefined} target="_blank" rel="noopener noreferrer" className="ui-banner-credit">© {siteConfig.banner.credit.text}</a>}</div>}
    <div className={`ui-grid${projectPage ? " ui-grid-project" : ""}${homePage ? " ui-grid-home" : ""}`}>
      {!homePage && <>
      <div className="ui-sidebar-slot" inert={projectPage} aria-hidden={projectPage}>
      <aside className="ui-sidebar" aria-label={text("博客信息", "部落格資訊", "Blog information")}>
        <section className="ui-card ui-profile"><Link to="/about/" aria-label={i18n(I18nKey.about)}>{index.profileImage && <img className="ui-profile-image" src={index.profileImage.src} width={index.profileImage.width} height={index.profileImage.height} alt={text("作者头像", "作者頭像", "Author profile image")} />}</Link><h2>{profileConfig.name}</h2><span className="ui-profile-rule" /><p>{profileConfig.bio}</p><div className="ui-social-links">{profileConfig.links.map(link => <a key={link.url} href={link.url} aria-label={link.name} target={link.url.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer"><Icon name={link.icon} size={24} /></a>)}</div></section>
        <section className="ui-card ui-widget"><h2>{i18n(I18nKey.categories)}</h2><ul className="ui-categories">{categories.map(([name, count]) => <li key={name}><Link to={getCategoryUrl(name)}>{name || i18n(I18nKey.uncategorized)}<span>{count}</span></Link></li>)}</ul></section>
        <section className="ui-card ui-widget"><h2>{i18n(I18nKey.tags)}</h2><motion.div className="ui-tags" animate={{ height: tags.length < 20 || tagsOpen ? "auto" : 120 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 32 }}>{tags.map(([name, count]) => <Link key={name} to={getTagUrl(name)} title={`${count} ${i18n(I18nKey.postsCount)}`}>{name}</Link>)}</motion.div>{tags.length >= 20 && <button className="ui-text-button" type="button" aria-expanded={tagsOpen} onClick={() => setTagsOpen(value => !value)}>{tagsOpen ? text("收起", "收起", "Less") : i18n(I18nKey.more)}</button>}</section>
      </aside>
      </div>
      </>}
      <main id="main-content" className={`ui-main${homePage ? " ui-home-main" : ""}`} tabIndex={-1}>{children}</main>
    </div>
    <footer className="ui-footer"><p>© {new Date().getFullYear()} {profileConfig.name}. {text("保留所有权利。", "保留所有權利。", "All Rights Reserved.")} <span aria-hidden="true"> / </span> <a href="/rss.xml">RSS</a> <span aria-hidden="true"> / </span> <a href="/sitemap-index.xml">{text("站点地图", "網站地圖", "Sitemap")}</a></p><p>{text("由", "由", "Powered by")} <a href="https://react.dev/" target="_blank" rel="noopener noreferrer">React</a> · {text("设计源自", "設計源自", "Design adapted from")} <a href="https://github.com/saicaca/fuwari" target="_blank" rel="noopener noreferrer">Fuwari</a></p></footer>
    <AnimatePresence>{backVisible && <motion.button type="button" className="ui-back-to-top ui-icon-button" aria-label={text("返回顶部", "返回頂端", "Back to Top")} initial={reduced ? false : { scale: 0.5, y: 15 }} animate={{ scale: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { scale: 0.5, opacity: 0 }} whileTap={reduced ? undefined : { scale: 0.92 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 350, damping: 26 }} onClick={() => window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" })}><Icon name="arrow" /></motion.button>}</AnimatePresence>
  </div>;
}
