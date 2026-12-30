import { useEffect, useState } from "react";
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

export function PostMeta({ post, linksOnly = false }: { post: PostSummary; linksOnly?: boolean }) {
	const { i18n, text, locale } = useI18n();
	const project = post.url.startsWith("/project/");
	function formatStat(value: string | null | undefined, sourceUrl?: string): string {
		if (sourceUrl && value === undefined) return text("加载中", "載入中", "Loading");
		if (sourceUrl && value === null) return text("暂不可用", "暫時無法使用", "Unavailable");
		if (typeof value === "string" && /^\d+$/.test(value)) return new Intl.NumberFormat(locale.replace("_", "-")).format(Number(value));
		return value || "";
	}
	const [liveStats, setLiveStats] = useState<Record<string, string | null>>({});
	useEffect(() => {
		const stats = post.projectStats?.filter(stat => stat.sourceUrl) || [];
		if (!stats.length) return;
		let cancelled = false;
		for (const stat of stats) {
			void fetch(stat.sourceUrl!, { headers: { Accept: "application/json" } })
				.then(response => {
					if (!response.ok) throw new Error(`Stat request failed: ${response.status}`);
					return response.json();
				})
				.then(data => {
					const result = (stat.valuePath || "value").split(".").reduce<unknown>((value, key) => {
						if (value && typeof value === "object") return (value as Record<string, unknown>)[key];
						return undefined;
					}, data);
					if (!cancelled) setLiveStats(current => ({ ...current, [stat.label]: result === undefined || result === null ? null : String(result) }));
				})
				.catch(() => {
					if (!cancelled) setLiveStats(current => ({ ...current, [stat.label]: null }));
				});
		}
		return () => { cancelled = true; };
	}, [post.projectStats]);
	const hasDistinctUpdate = Boolean(post.updated && post.updated !== post.published);
	return (
		<div className="ui-post-meta">
			{!linksOnly && <div className="ui-meta-date">
				<span className="meta-icon"><Icon name="calendar" /></span>
				<time className="text-50 text-sm font-medium" dateTime={post.published}>
					{formatDate(post.published)}
				</time>
			</div>}

			{!linksOnly && hasDistinctUpdate && post.updated && (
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
									className="link-lg transition text-50 font-medium hover:text-[var(--primary)] whitespace-nowrap"
								>
									{tag.trim()}
								</Link>
							</span>
						))
					) : (
						<span className="text-50 font-medium">{i18n(I18nKey.noTags)}</span>
					)}
				</div>
			</div>}

			{project && post.projectLinks?.map((item) => (
				<a key={`${item.label}-${item.url}`} className="ui-project-link" href={item.url} target="_blank" rel="noopener noreferrer">
					<span className="meta-icon"><Icon name={item.icon} /></span>
					<span>{item.label}</span>
				</a>
			))}

			{project && post.projectStats?.map((stat) => (
				<div key={`${stat.label}-${stat.sourceUrl || stat.value}`} className="ui-project-stat">
					<span className="meta-icon"><Icon name="views" /></span>
					<span>{stat.label}：{formatStat(stat.sourceUrl ? (Object.hasOwn(liveStats, stat.label) ? liveStats[stat.label] : undefined) : stat.value, stat.sourceUrl)}</span>
				</div>
			))}
		</div>
	);
}
