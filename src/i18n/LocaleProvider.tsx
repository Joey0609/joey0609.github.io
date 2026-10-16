import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { siteConfig } from "../config";
import { getTranslation, isLocale, locales, type Locale } from "./translation";
import type I18nKey from "./i18nKey";

const defaultLocale: Locale = isLocale(siteConfig.lang) ? siteConfig.lang : "zh_CN";
const LocaleContext = createContext({
  locale: defaultLocale,
  setLocale: (_locale: Locale) => {},
});
export function LocaleProvider({ children }: { children: ReactNode }) {
  // 服务端和首次水合使用同一默认值，之后读取访客保存的语言。
  const [locale, updateLocale] = useState<Locale>(defaultLocale);
  useEffect(() => {
    try { const saved = localStorage.getItem("locale"); if (isLocale(saved)) updateLocale(saved); } catch {}
    const synchronize = (event: StorageEvent) => {
      if (event.key === "locale") updateLocale(isLocale(event.newValue) ? event.newValue : defaultLocale);
    };
    window.addEventListener("storage", synchronize);
    return () => window.removeEventListener("storage", synchronize);
  }, []);
  useEffect(() => { document.documentElement.lang = locale.replace("_", "-"); }, [locale]);
  const setLocale = useCallback((value: Locale) => {
    if (!isLocale(value)) return;
    updateLocale(value);
    try { localStorage.setItem("locale", value); } catch {}
  }, []);
  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
export function useI18n() {
  const context = useContext(LocaleContext);
  const i18n = useCallback((key: I18nKey) => getTranslation(context.locale)[key], [context.locale]);
  const text = useCallback((zh: string, tw: string, en: string) => context.locale === "en" ? en : context.locale === "zh_TW" ? tw : zh, [context.locale]);
  return { ...context, i18n, text };
}
export function LanguageControl() {
  const { locale, setLocale, text } = useI18n();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<Array<HTMLButtonElement | null>>([]);
  const label = text("界面语言", "介面語言", "Interface language");
  const focusSelected = () => requestAnimationFrame(() => items.current[locales.findIndex(item => item.value === locale)]?.focus());
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return <div className="ui-language-control" ref={root}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}
    onPointerEnter={event => { if (event.pointerType === "mouse") setOpen(true); }}
    onPointerLeave={event => { if (event.pointerType === "mouse") setOpen(false); }}>
    <button ref={trigger} className="ui-icon-button" type="button" aria-label={label} title={locales.find(item => item.value === locale)?.label} aria-haspopup="menu" aria-expanded={open} aria-controls="language-menu"
      onClick={event => { if (event.detail === 0 || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) setOpen(value => !value); }}
      onKeyDown={event => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); focusSelected(); }
      }}><span className="ui-language-symbol" aria-hidden="true">文<span>A</span></span></button>
    <AnimatePresence>{open && <motion.div id="language-menu" role="menu" aria-label={label} className="ui-popover ui-language-popover"
      initial={reduced ? false : { opacity: 0, y: -6, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: .98 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30, mass: .8 }}
      onKeyDown={event => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const current = items.current.findIndex(item => item === document.activeElement);
        const next = event.key === "Home" ? 0 : event.key === "End" ? locales.length - 1 : (current + (event.key === "ArrowDown" ? 1 : -1) + locales.length) % locales.length;
        items.current[next]?.focus();
      }}>{locales.map((item, index) => <button key={item.value} ref={element => { items.current[index] = element; }} type="button" role="menuitemradio" aria-checked={locale === item.value} className="ui-popover-item" lang={item.value.replace("_", "-")}
        onClick={() => { setLocale(item.value); setOpen(false); trigger.current?.focus(); }}>{item.label}</button>)}</motion.div>}</AnimatePresence>
  </div>;
}

