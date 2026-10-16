import { PostMeta } from "../../ui/PostMeta";
import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { getProject } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";
import { siteConfig } from "../../config";
import { Markdown } from "../../features/markdown/Markdown";
import { TableOfContents } from "../../features/toc/TableOfContents";
import I18nKey from "../../i18n/i18nKey";
import { useI18n } from "../../i18n/LocaleProvider";

export function loader({ params }: LoaderFunctionArgs) {
	const project = getProject(params["*"] || "");
	if (!project) throw new Response("Not found", { status: 404 });
	return { project };
}

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => loaderData ? pageMeta(loaderData.project.title, loaderData.project.description, loaderData.project.url, true) : pageMeta("Not found");

export default function ProjectPage() {
	const { project } = useLoaderData<typeof loader>();
	const { i18n } = useI18n();
	const jsonLd = { "@context": "https://schema.org", "@type": "CreativeWork", name: project.title, description: project.description || project.title, datePublished: project.published.slice(0, 10), ...(project.updated ? { dateModified: project.updated.slice(0, 10) } : {}), inLanguage: (project.lang || siteConfig.lang).replace("_", "-") };
	return <>
		<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
		<article className="ui-card ui-article" lang={(project.lang || siteConfig.lang).replace("_", "-")}>
			<p className="ui-reading-time">{project.words} {i18n(project.words === 1 ? I18nKey.wordCount : I18nKey.wordsCount)} <span aria-hidden="true"> · </span> {project.minutes} {i18n(project.minutes === 1 ? I18nKey.minuteCount : I18nKey.minutesCount)}</p>
			<h1 className="ui-article-title" data-pagefind-body data-pagefind-meta="title" data-pagefind-weight="10">{project.title}</h1>
			<PostMeta post={project} />
			<Markdown html={project.html} cover={project.showCover ? project.cover : undefined} coverAlt={project.title} />
		</article>
		<TableOfContents headings={project.headings} />
	</>;
}

