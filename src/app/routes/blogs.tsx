import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { Link } from "../../ui/Link";
import { contentIndex } from "../../lib/content.server";
import { PAGE_SIZE } from "../../constants/constants";
import { PostCard } from "../../ui/PostCard";
import { pageMeta } from "../../lib/seo";
import { Icon } from "../../ui/Icon";
import { useI18n } from "../../i18n/LocaleProvider";

export function loader({ params }: LoaderFunctionArgs) {
  const page = params.page ? Number(params.page) : 1;
  const totalPages = Math.max(1, Math.ceil(contentIndex.posts.length / PAGE_SIZE));
  if (!Number.isInteger(page) || page < 1 || page > totalPages || (params.page && !/^\d+$/.test(params.page))) throw new Response("Not found", { status: 404 });
  return { posts: contentIndex.posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, totalPages };
}
export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
  const page = loaderData?.page || 1;
  return pageMeta(page > 1 ? `Blogs · Page ${page}` : "Blogs", undefined, page > 1 ? `/blogs/page/${page}/` : "/blogs/");
};
export default function BlogsPage() {
  const { text } = useI18n();
  const { posts, page, totalPages } = useLoaderData<typeof loader>();
  return <><h1 className="sr-only">{text("最新文章", "最新文章", "Latest articles")}</h1><div className="ui-post-list">{posts.map(post => <PostCard key={post.slug} post={post} />)}</div>{!posts.length && <section className="ui-card ui-empty">{text("暂无文章。", "暫無文章。", "No articles yet.")}</section>}<nav className="ui-pagination" aria-label={text("分页", "分頁", "Pagination")}><Link to={page <= 2 ? "/blogs/" : `/blogs/page/${page - 1}/`} aria-disabled={page === 1} tabIndex={page === 1 ? -1 : undefined} className={page === 1 ? "disabled" : ""}><Icon name="chevronLeft" /><span className="sr-only">{text("上一页", "上一頁", "Previous page")}</span></Link>{Array.from({ length: totalPages }, (_, i) => i + 1).map(number => <Link key={number} to={number === 1 ? "/blogs/" : `/blogs/page/${number}/`} aria-current={number === page ? "page" : undefined}>{number}</Link>)}<Link to={`/blogs/page/${page + 1}/`} aria-disabled={page === totalPages} tabIndex={page === totalPages ? -1 : undefined} className={page === totalPages ? "disabled" : ""}><Icon name="chevronRight" /><span className="sr-only">{text("下一页", "下一頁", "Next page")}</span></Link></nav></>;
}
