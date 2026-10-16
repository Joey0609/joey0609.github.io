import { LocaleProvider, useI18n } from "../i18n/LocaleProvider";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLoaderData, isRouteErrorResponse, useRouteError } from "react-router";
import type { ReactNode } from "react";
import { ThemeProvider } from "../features/theme/ThemeProvider";
import { SiteShell } from "../ui/SiteShell";
import { contentIndex } from "../lib/content.server";
import { siteConfig } from "../config";
import { defaultFavicons } from "../constants/icon";
import { pageMeta } from "../lib/seo";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/jetbrains-mono/wght-italic.css";
import "katex/dist/katex.css";
import "photoswipe/style.css";
import "../styles/variables.styl";
import "../styles/react.css";
import "../styles/markdown-extend.styl";
import "../generated/code.css";

export function loader() { return { index: contentIndex }; }
export function meta() { return pageMeta(); }

const bootstrapTheme = `(()=>{let m='auto',h=${siteConfig.themeColor.hue};try{const s=localStorage.getItem('theme');if(['light','dark','auto'].includes(s))m=s;const v=localStorage.getItem('hue');if(v!==null&&v.trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=360)h=Math.round(Number(v)/5)*5}catch{}document.documentElement.classList.toggle('dark',m==='dark'||(m==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches));document.documentElement.style.setProperty('--hue',String(h));})();`;

export function Layout({ children }: { children: ReactNode }) {
  const favicons = siteConfig.favicon.length ? siteConfig.favicon : defaultFavicons;
  const language = siteConfig.lang;
  return <html lang={language.replace("_", "-")} suppressHydrationWarning><head><meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><script dangerouslySetInnerHTML={{ __html: bootstrapTheme }} /><Meta /><Links /><script src="https://cdn.counter.dev/script.js" data-id="0208cb8b-4c1b-4996-b09e-dc4c551828a5" data-utcoffset="8" />{favicons.map(icon => <link key={`${icon.src}-${icon.theme}`} rel="icon" href={icon.src} sizes={icon.sizes} media={icon.theme ? `(prefers-color-scheme: ${icon.theme})` : undefined} />)}<link rel="alternate" type="application/rss+xml" title={siteConfig.title} href="/rss.xml" /></head><body>{children}<ScrollRestoration /><Scripts /></body></html>;
}

export default function App() {
  const { index } = useLoaderData<typeof loader>();
  return <LocaleProvider><ThemeProvider><SiteShell index={index}><Outlet /></SiteShell></ThemeProvider></LocaleProvider>;
}

export function ErrorBoundary() {
  const { text } = useI18n();
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? error.status === 404 ? text("找不到此页面。", "找不到此頁面。", "This page could not be found.") : error.statusText : text("页面加载失败，请重试。", "頁面載入失敗，請重試。", "The page could not be loaded. Please try again.");
  return <div className="ui-error-page ui-card"><h1>{isRouteErrorResponse(error) ? error.status : text("无法加载页面", "無法載入頁面", "Unable to load page")}</h1><p>{message}</p><a href="/">{text("返回首页", "返回首頁", "Return home")}</a></div>;
}


