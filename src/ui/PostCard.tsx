import { Link, postTransitionName } from "./Link";
import { Icon } from "./Icon";

import I18nKey from "@/i18n/i18nKey";
import { useI18n } from "@/i18n/LocaleProvider";
import type { PostSummary } from "@/lib/content-types";
import { PostMeta } from "./PostMeta";

export function PostCard({ post }: { post: PostSummary }) {
  const { i18n, text } = useI18n();
	const coverSrc = post.cover?.src || post.image;
	// showCover 仅控制详情页，列表封面沿用原站的 image 字段语义。
	const hasCover = Boolean(coverSrc);
	const description = post.description || post.excerpt;
	const postUrl = post.url || `/posts/${post.slug}/`;

	return (
		<article className="ui-post-card card-base">
			<div className="ui-post-card-body">
				<Link className="ui-post-title" to={postUrl} style={{ viewTransitionName: postTransitionName(post.slug) }}>
					{post.title}
					<span className="ui-post-title-arrow"><Icon name="chevronRight" size={24} /></span>
				</Link>

				<PostMeta post={post} />

				<div className="ui-post-description">
					{description}
				</div>

				<div className="ui-reading-time">
					<span>
						{post.words} {i18n(post.words === 1 ? I18nKey.wordCount : I18nKey.wordsCount)}
					</span>
					<span aria-hidden="true">|</span>
					<span>
						{post.minutes} {i18n(post.minutes === 1 ? I18nKey.minuteCount : I18nKey.minutesCount)}
					</span>
				</div>
			</div>

			{hasCover ? (
				<Link className="ui-post-cover" to={postUrl} aria-label={post.title}>
					<img
						src={coverSrc}
						alt={`${text("封面：", "封面：", "Cover: ")}${post.title}`}
						width={post.cover?.width}
						height={post.cover?.height}
						loading="lazy"
					/>
					<span className="ui-post-cover-overlay" aria-hidden="true" />
					<span className="ui-post-cover-arrow"><Icon name="chevronRight" size={48} /></span>
				</Link>
			) : (
				<Link className="ui-post-card-enter" to={postUrl} aria-label={post.title}>
					<span aria-hidden="true"><Icon name="chevronRight" size={36} /></span>
				</Link>
			)}
		</article>
	);
}

