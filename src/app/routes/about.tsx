import { useLoaderData } from "react-router";
import { getAbout } from "../../lib/content.server";
import { Markdown } from "../../features/markdown/Markdown";
import { ReadingLayout } from "../../features/orbit/Reading";
import { profileConfig } from "../../config";
import { pageMeta } from "../../lib/seo";
import I18nKey from "../../i18n/i18nKey";
import { i18n } from "../../i18n/translation";

export function loader() { return getAbout(); }
export function meta() { return pageMeta(i18n(I18nKey.about), i18n(I18nKey.about), "/about/"); }
export default function AboutPage() {
  const { html, headings } = useLoaderData<typeof loader>();
  return <ReadingLayout headings={headings}>
    <section className="ui-card ui-article orbit-about">
      <div className="about-portrait"><img alt="" src={profileConfig.avatar} width="64" height="64"/>{profileConfig.name}</div>
      <Markdown html={html}/>
    </section>
  </ReadingLayout>;
}
