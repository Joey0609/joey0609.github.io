import { Link, postTransitionName } from "./Link";
import { PostMeta } from "./PostMeta";
import { useI18n } from "../i18n/LocaleProvider";
import type { PostSummary } from "../lib/content-types";
import { OrbitIcon } from "../features/orbit/OrbitIcon";
import { Stars } from "../features/orbit/Stars";
import { PaperLinks } from "../features/orbit/PaperLinks";

export function PostCard({ post, research = false }: { post: PostSummary; research?: boolean }) {
  const { text } = useI18n();
  const project = post.url.startsWith("/project/");
  // showCover applies to detail pages only. A missing image leaves room for the text.
  const image = post.cover?.src || post.image;
  const description = post.description || post.excerpt;
  return <article className={`orbit-entry orbit-glass${project ? " is-project" : ""}`} data-content-slug={post.slug}>
    <div className="entry-copy">
      <div className="entry-label">
        <OrbitIcon name={project ? post.featured?.icon ?? "tiles" : research ? "cap" : "pen"} size={18}/>
        <time dateTime={post.published}>{post.published.slice(0, 10).replaceAll("-", ".")}</time>
        {project ? <Stars project={post}/> : <span>{post.minutes} {text("分钟阅读", "分鐘閱讀", "min read")}</span>}
      </div>
      <h2><Link to={post.url} style={{ viewTransitionName: postTransitionName(post.slug) }}>{post.title}</Link></h2>
      {description && <p>{description}</p>}
      {research ? <PaperLinks post={post}/> : <PostMeta post={post} linksOnly/>}
    </div>
    {(image || project) && <div className="entry-art" aria-hidden="true">
      {image ? <img src={image} loading="lazy" alt="" width={post.cover?.width} height={post.cover?.height}/> : <OrbitIcon name="tiles" size={60}/>}
    </div>}
  </article>;
}
