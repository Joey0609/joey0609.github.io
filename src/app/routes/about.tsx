import { useLoaderData } from "react-router";
import { getAbout } from "../../lib/content.server";
import { Markdown } from "../../features/markdown/Markdown";
import { pageMeta } from "../../lib/seo";
import I18nKey from "../../i18n/i18nKey";
import { i18n } from "../../i18n/translation";

export function loader() { return getAbout(); }
export function meta() { return pageMeta(i18n(I18nKey.about), i18n(I18nKey.about), "/about/"); }
export default function AboutPage() {
  const { html } = useLoaderData<typeof loader>();
  return <section className="ui-card ui-article"><Markdown html={html} indexForSearch /></section>;
}
