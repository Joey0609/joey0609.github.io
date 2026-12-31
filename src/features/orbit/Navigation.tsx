import { startTransition, useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { AnimatePresence, motion, type MotionProps } from "motion/react";
import { useLocation, useNavigation } from "react-router";
import { siteConfig, navBarConfig, profileConfig } from "../../config";
import { LinkPreset } from "../../types/config";
import { useI18n } from "../../i18n/LocaleProvider";
import { locales } from "../../i18n/translation";
import { Icon } from "../../ui/Icon";
import { Link } from "../../ui/Link";
import { useTheme } from "../theme/ThemeProvider";
import { useOrbitMotion } from "./MotionPreference";
import { OrbitIcon, type OrbitGlyph } from "./OrbitIcon";
import { useThemeReveal } from "./useThemeReveal";

function sectionUrl(pathname: string) {
  const section = pathname.split("/")[1];
  return section === "posts" || section === "archive" ? "/blogs/" : section ? `/${section}/` : "/";
}

export function Navigation() {
  const { text } = useI18n();
  const { pathname } = useLocation();
  const { location: pending } = useNavigation();
  const [hover, setHover] = useState<string | null>(null);
  const active = sectionUrl(pathname);
  const highlight = hover ?? (pending ? sectionUrl(pending.pathname) : active);
  const { reduced } = useOrbitMotion();
  // Let the router's pending destination render before dropping the pointer preview.
  const clearPreview = () => startTransition(() => setHover(null));
  useEffect(() => setHover(null), [pathname]);
  const presets: Record<LinkPreset, { url: string; name: string; icon: OrbitGlyph }> = {
    [LinkPreset.Home]: { url: "/", name: text("首页", "首頁", "Home"), icon: "home" },
    [LinkPreset.Project]: { url: "/project/", name: text("我的项目", "我的專案", "Projects"), icon: "tiles" },
    [LinkPreset.Blogs]: { url: "/blogs/", name: text("近期文章", "近期文章", "Blog"), icon: "pen" },
    [LinkPreset.Archive]: { url: "/archive/", name: text("归档", "歸檔", "Archive"), icon: "list" },
    [LinkPreset.Research]: { url: "/research/", name: text("研究论文", "研究論文", "Research"), icon: "cap" },
    [LinkPreset.About]: { url: "/about/", name: text("关于我", "關於我", "About"), icon: "smile" },
  };
  return <nav className="orbit-nav orbit-glass" aria-label={text("主导航", "主導覽", "Main navigation")}
    onMouseLeave={clearPreview} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) clearPreview(); }}>
    {navBarConfig.links.map(entry => {
      const item = typeof entry === "number" ? presets[entry] : entry;
      const { name, url } = item;
      if ("external" in item && item.external) return <a key={url} href={url} target="_blank" rel="noreferrer">{name}<Icon name="external" size={14}/></a>;
      return <Link key={url} to={url} aria-current={active === url ? "page" : undefined}
        onPointerEnter={e => {
          // Removing a view-transition snapshot fires pointerenter from <html> under a stationary cursor.
          if (e.pointerType === "mouse" && e.relatedTarget !== document.documentElement) setHover(url);
        }} onFocus={() => setHover(url)}
        data-highlight={highlight === url || undefined}>
        {highlight === url && <motion.span className="orbit-indicator" layoutId="orbit-navigation" layout="x"
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 410, damping: 31, mass: .82 }}/>}
        <OrbitIcon name={"icon" in item ? item.icon : "go"}/><span>{name}</span>
      </Link>;
    })}
  </nav>;
}

function useToolMenu() {
  const { reduced } = useOrbitMotion();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  useEffect(() => { setOpen(false); }, [location]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  function onBlur(e: FocusEvent<HTMLDivElement>) {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }
  return {
    open, setOpen, trigger, group: { ref: panel, onBlur },
    motionProps: {
      initial: reduced ? false : { opacity: 0, y: -6, scale: .97 },
      animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -4, scale: .98 },
      transition: reduced ? { duration: 0 } : { type: "spring", stiffness: 415, damping: 32 },
    } satisfies MotionProps,
  };
}

function LanguageControl() {
  const { locale, setLocale, text } = useI18n();
  const { open, setOpen, trigger, group, motionProps } = useToolMenu();
  const items = useRef<Array<HTMLButtonElement | null>>([]);
  const label = text("语言", "語言", "Language");
  const selected = locales.findIndex(item => item.value === locale);
  useEffect(() => {
    if (open) items.current[selected]?.focus({ preventScroll: true });
  }, [open, selected]);

  return <div className="ui-language-control" {...group}>
    <button ref={trigger} className="ui-icon-button" type="button" aria-label={label} title={locales[selected].label}
      aria-haspopup="menu" aria-expanded={open} aria-controls="language-menu" onClick={() => setOpen(value => !value)}
      onKeyDown={event => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); }
      }}><OrbitIcon name="language" size={23}/></button>
    <AnimatePresence>{open && <motion.div id="language-menu" role="menu" aria-label={label} className="ui-popover ui-language-popover" {...motionProps}
      onKeyDown={event => {
        if (event.key === "Tab") { setOpen(false); return; }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const current = items.current.findIndex(item => item === document.activeElement);
        const next = event.key === "Home" ? 0 : event.key === "End" ? locales.length - 1 : (current + (event.key === "ArrowDown" ? 1 : -1) + locales.length) % locales.length;
        items.current[next]?.focus();
      }}>
      {locales.map((item, index) => <button key={item.value} ref={element => { items.current[index] = element; }} type="button" tabIndex={-1}
        role="menuitemradio" aria-checked={locale === item.value} className="ui-popover-item" lang={item.value.replace("_", "-")}
        onClick={() => { setLocale(item.value); setOpen(false); trigger.current?.focus({ preventScroll: true }); }}>
        {item.label}{locale === item.value && <OrbitIcon name="check" size={18}/>}
      </button>)}
    </motion.div>}</AnimatePresence>
  </div>;
}

export function SiteTools({ children }: { children: ReactNode }) {
  const { text } = useI18n();
  const { setMode, hue, setHue, resetHue } = useTheme();
  const { reduced } = useOrbitMotion();
  const { button, changeTheme } = useThemeReveal(setMode, reduced);
  const { open, setOpen, trigger, group, motionProps } = useToolMenu();
  const [liked, setLiked] = useState(false);
  useEffect(() => {
    try { setLiked(localStorage.getItem("joey-low-orbit-like") === "1"); } catch { /* optional */ }
  }, []);

  return <div className="ui-header-actions orbit-tools">
    <button type="button" ref={button} className="sky-toggle ui-icon-button" onClick={changeTheme} aria-label={text("切换昼夜", "切換晝夜", "Toggle light or dark theme")}>
      <OrbitIcon name="moon" size={23}/><OrbitIcon name="sun" size={23}/>
    </button>
    <LanguageControl />
    {children}
    <div className="orbit-options" {...group}>
      <button type="button" ref={trigger} className="ui-icon-button" aria-controls="site-preferences" aria-expanded={open}
        aria-label={text("更多", "更多", "More")} onClick={() => setOpen(v => !v)}><OrbitIcon name="more" size={22}/></button>
      <AnimatePresence>{open && <motion.div className="orbit-popover ui-popover" id="site-preferences" {...motionProps}>
        {!siteConfig.themeColor.fixed && <><div className="orbit-hue"><Icon name="palette"/>
          <input aria-label={text("主题色", "主題色", "Accent hue")} className="ui-theme-hue-slider" type="range" min={0} max={360} step={5} value={hue} onChange={e => setHue(e.target.valueAsNumber)}/>
          <button type="button" aria-label={text("重置主题色", "重設主題色", "Reset accent")} onClick={resetHue}><Icon name="reset" size={15}/></button>
        </div><hr/></>}
        <Link to="/archive/"><OrbitIcon name="list"/>{text("文章归档", "文章歸檔", "Archive")}</Link>
        {profileConfig.links.map(item => <a href={item.url} key={item.url} target={item.url.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer"><Icon name={item.icon}/>{item.name}</a>)}
        <a href="/rss.xml"><OrbitIcon name="rss"/>RSS</a>
        <button type="button" aria-pressed={liked} className="orbit-like" onClick={() => {
          setLiked(!liked);
          try { localStorage.setItem("joey-low-orbit-like", liked ? "0" : "1"); } catch { /* optional */ }
        }}><OrbitIcon name="heart"/>{liked ? text("已喜欢", "已喜歡", "Liked") : text("喜欢本站", "喜歡本站", "Like this site")}</button>
      </motion.div>}</AnimatePresence>
    </div>
  </div>;
}
