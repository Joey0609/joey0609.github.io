import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { siteConfig } from "../config";
import { getTranslation, isLocale, type Locale } from "./translation";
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
