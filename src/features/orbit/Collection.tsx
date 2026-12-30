import type { PostSummary } from "../../lib/content-types";
import { useI18n } from "../../i18n/LocaleProvider";
import { PostCard } from "../../ui/PostCard";
import { Link } from "../../ui/Link";
import { Icon } from "../../ui/Icon";
import { OrbitIcon, Underline } from "./OrbitIcon";

type Props = { kind: "project" | "blogs" | "research"; items: PostSummary[]; page?: number; totalPages?: number };

export function Collection({ kind, items, page = 1, totalPages = 1 }: Props) {
  const { text } = useI18n();
  const title = {
    project: text("我的项目", "我的專案", "Projects"),
    blogs: text("近期文章", "近期文章", "Recent posts"),
    research: text("研究论文", "研究論文", "Research"),
  }[kind];
  const href = (number: number) => number === 1 ? `/${kind}/` : `/${kind}/page/${number}/`;
  return <section className={`orbit-collection collection-${kind}`}>
    <header className="orbit-page-title"><h1>{title}<Underline/></h1>
      {kind === "blogs" && <Link className="orbit-glass" to="/archive/"><OrbitIcon name="list" size={18}/>{text("归档", "歸檔", "Archive")}</Link>}
    </header>
    <div className="orbit-entries">{items.map(post => <PostCard key={post.slug} post={post} research={kind === "research"}/>)}</div>
    {!items.length && <p className="ui-card ui-empty">{kind === "project" ? text("暂无项目。", "暫無專案。", "No projects yet.") : text("暂无文章。", "暫無文章。", "No articles yet.")}</p>}
    {totalPages > 1 && <nav className="ui-pagination" aria-label={text("分页", "分頁", "Pagination")}>
      {page > 1 && <Link to={href(page - 1)} aria-label={text("上一页", "上一頁", "Previous page")}><Icon name="chevronLeft"/></Link>}
      {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => <Link key={n} to={href(n)} aria-current={n === page ? "page" : undefined}>{n}</Link>)}
      {page < totalPages && <Link to={href(page + 1)} aria-label={text("下一页", "下一頁", "Next page")}><Icon name="chevronRight"/></Link>}
    </nav>}
  </section>;
}
