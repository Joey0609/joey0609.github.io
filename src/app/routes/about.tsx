import { useLoaderData, useLocation } from "react-router";
import { getAbout } from "../../lib/content.server";
import { Markdown } from "../../features/markdown/Markdown";
import { pageMeta } from "../../lib/seo";
import I18nKey from "../../i18n/i18nKey";
import { i18n } from "../../i18n/translation";

export function loader() { return getAbout(); }
export function meta() { return pageMeta(i18n(I18nKey.about), i18n(I18nKey.about), "/"); }
export default function AboutPage() {
  const { html } = useLoaderData<typeof loader>();
  const { pathname } = useLocation();
  const alias = pathname === "/about/" || pathname === "/about";
  // 兼容地址照常显示正文，但不输出 Pagefind 收录标记，个人介绍仅收录首页一次。
  return <section className="ui-card ui-article"><Markdown html={html} indexForSearch={!alias} /></section>;
}
