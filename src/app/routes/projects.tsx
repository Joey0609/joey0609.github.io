import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { contentIndex } from "../../lib/content.server";
import { PAGE_SIZE } from "../../constants/constants";
import { PostCard } from "../../ui/PostCard";
import { pageMeta } from "../../lib/seo";
import { Icon } from "../../ui/Icon";
import { useI18n } from "../../i18n/LocaleProvider";

export function loader({ params }: LoaderFunctionArgs) {
	const page = params.page ? Number(params.page) : 1;
	const totalPages = Math.max(1, Math.ceil(contentIndex.projects.length / PAGE_SIZE));
	if (!Number.isInteger(page) || page < 1 || page > totalPages || (params.page && !/^\d+$/.test(params.page))) throw new Response("Not found", { status: 404 });
	return { projects: contentIndex.projects.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, totalPages };
}

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
	const page = loaderData?.page || 1;
	return pageMeta(page > 1 ? `Projects · Page ${page}` : "Projects", undefined, page > 1 ? `/project/page/${page}/` : "/project/");
};

export default function ProjectsPage() {
	const { projects, page, totalPages } = useLoaderData<typeof loader>();
	const { text } = useI18n();
	return <>
		<h1 className="sr-only">{text("项目", "專案", "Projects")}</h1>
		<div className="ui-post-list">{projects.map(project => <PostCard key={project.slug} post={project} />)}</div>
		{!projects.length && <section className="ui-card ui-empty">{text("暂无项目。", "暫無專案。", "No projects yet.")}</section>}
		{totalPages > 1 && <nav className="ui-pagination" aria-label={text("分页", "分頁", "Pagination")}>
			<Link to={page <= 2 ? "/project/" : `/project/page/${page - 1}/`} aria-disabled={page === 1} tabIndex={page === 1 ? -1 : undefined} className={page === 1 ? "disabled" : ""}><Icon name="chevronLeft" /><span className="sr-only">{text("上一页", "上一頁", "Previous page")}</span></Link>
			{Array.from({ length: totalPages }, (_, i) => i + 1).map(number => <Link key={number} to={number === 1 ? "/project/" : `/project/page/${number}/`} aria-current={number === page ? "page" : undefined}>{number}</Link>)}
			<Link to={`/project/page/${page + 1}/`} aria-disabled={page === totalPages} tabIndex={page === totalPages ? -1 : undefined} className={page === totalPages ? "disabled" : ""}><Icon name="chevronRight" /><span className="sr-only">{text("下一页", "下一頁", "Next page")}</span></Link>
		</nav>}
	</>;
}
