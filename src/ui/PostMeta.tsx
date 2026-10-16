import { Link } from "./Link";
import { Icon } from "./Icon";

import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { useI18n } from "@/i18n/LocaleProvider";
import type { PostSummary } from "@/lib/content-types";

function formatDate(value: string): string {
	return value.slice(0, 10);
}

function categoryToArchiveQuery(category: string): string {
	const normalized = category.trim();
	if (
		!normalized ||
		normalized.toLowerCase() === i18n(I18nKey.uncategorized).toLowerCase()
	) {
		return "?uncategorized=true";
	}
	return `?category=${encodeURIComponent(normalized)}`;
}

export function PostMeta({ post }: { post: PostSummary }) {
  const { i18n, text } = useI18n();
  const project = post.url.startsWith("/project/");
	const hasDistinctUpdate = Boolean(post.updated && post.updated !== post.published);
	return (
		<div className="ui-post-meta">
			<div className="ui-meta-date">
				<span className="meta-icon"><Icon name="calendar" /></span>
				<time className="text-50 text-sm font-medium" dateTime={post.published}>
					{formatDate(post.published)}
				</time>
			</div>

			{hasDistinctUpdate && post.updated && (
				<div className="ui-meta-date ui-meta-updated">
					<span className="meta-icon"><Icon name="calendarEdit" /></span>
					<time className="text-50 text-sm font-medium" dateTime={post.updated}>
						{formatDate(post.updated)}
					</time>
				</div>
			)}

			{!project && <div className="ui-meta-category">
				<span className="meta-icon"><Icon name="book" /></span>
				<Link
					to={{ pathname: "/archive/", search: categoryToArchiveQuery(post.category) }}
					aria-label={`${text("查看分类：", "查看分類：", "Category: ")}${post.category || i18n(I18nKey.uncategorized)}`}
					className="link-lg transition text-50 text-sm font-medium hover:text-[var(--primary)] whitespace-nowrap"
				>
					{post.category || i18n(I18nKey.uncategorized)}
				</Link>
			</div>}

			{!project && <div className="ui-meta-tags">
				<span className="meta-icon"><Icon name="tag" /></span>
				<div className="ui-meta-tag-list">
					{post.tags.length > 0 ? (
						post.tags.map((tag, index) => (
							<span className="ui-meta-tag-item" key={`${tag}-${index}`}>
								{index > 0 && <span className="ui-meta-tag-divider" aria-hidden="true">/</span>}
								<Link
									to={{ pathname: "/archive/", search: `?tag=${encodeURIComponent(tag.trim())}` }}
									aria-label={`${text("查看标签：", "查看標籤：", "Tag: ")}${tag.trim()}`}
									className="link-lg transition text-50 text-[.875rem] leading-none font-medium hover:text-[var(--primary)] whitespace-nowrap"
								>
									{tag.trim()}
								</Link>
							</span>
						))
					) : (
						<span className="text-50 text-[.875rem] leading-none font-medium">{i18n(I18nKey.noTags)}</span>
					)}
				</div>
			</div>}
		</div>
	);
}

