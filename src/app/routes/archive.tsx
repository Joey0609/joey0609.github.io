import { useEffect, useMemo, useState } from "react";
import { useLoaderData, useSearchParams } from "react-router";
import { Link } from "../../ui/Link";
import { OrbitIcon, Underline } from "../../features/orbit/OrbitIcon";
import { useBookmarks } from "../../features/orbit/bookmarks";
import { contentIndex } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";

export function meta() { return pageMeta("Archive", "Browse articles by year, category and tag.", "/archive/"); }
import type { PostSummary } from "../../lib/content-types";
import I18nKey from "../../i18n/i18nKey";
import { useI18n } from "../../i18n/LocaleProvider";

export function loader() {
	return { posts: contentIndex.posts };
}

interface PostGroup {
	year: number;
	posts: PostSummary[];
}

export default function ArchivePage() {
	const { i18n, text } = useI18n();
	const { posts } = useLoaderData<typeof loader>();
	const [searchParams, setSearchParams] = useSearchParams();
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	const selectedTags = mounted ? searchParams.getAll("tag") : [];
	const selectedCategories = mounted ? searchParams.getAll("category") : [];
	const uncategorized = mounted && searchParams.has("uncategorized");
	const savedOnly = mounted && searchParams.has("saved");
	const bookmarks = useBookmarks();

	const categories = useMemo(
		() =>
			Array.from(
				new Set(
					posts
						.map((post) => post.category?.trim() ?? "")
						.filter((category) => category.length > 0),
				),
			).sort((a, b) => a.localeCompare(b)),
		[posts],
	);

	const filteredPosts = useMemo(() => {
		let result = savedOnly ? posts.filter(post => bookmarks.includes(post.url)) : posts;
		if (selectedTags.length > 0) {
			result = result.filter((post) =>
				post.tags.some((tag) => selectedTags.includes(tag)),
			);
		}
		if (selectedCategories.length > 0 || uncategorized) {
			result = result.filter((post) =>
				selectedCategories.includes(post.category.trim()) || (uncategorized && !post.category.trim()),
			);
		}
		return result;
	}, [posts, selectedTags, selectedCategories, uncategorized, savedOnly, bookmarks]);

	const groups = useMemo(() => {
		const byYear = new Map<number, PostSummary[]>();
		for (const post of filteredPosts) {
			const year = Number(post.published.slice(0, 4));
			const group = byYear.get(year) ?? [];
			group.push(post);
			byYear.set(year, group);
		}
		return Array.from(byYear, ([year, yearPosts]) => ({
			year,
			posts: yearPosts,
		})).sort((a, b) => b.year - a.year);
	}, [filteredPosts]);

	function toggleCategory(category: string) {
		const next = new URLSearchParams(searchParams);
		const current = next.getAll("category");
		next.delete("category");
		const updated = current.includes(category)
			? current.filter((item) => item !== category)
			: [...current, category];
		for (const item of updated) next.append("category", item);
		setSearchParams(next);
	}

	function toggleUncategorized() {
		const next = new URLSearchParams(searchParams);
		if (next.has("uncategorized")) next.delete("uncategorized");
		else next.set("uncategorized", "true");
		setSearchParams(next);
	}

	function removeTag(indexToRemove: number) {
		const next = new URLSearchParams(searchParams);
		const tags = next.getAll("tag");
		tags.splice(indexToRemove, 1);
		next.delete("tag");
		for (const tag of tags) next.append("tag", tag);
		setSearchParams(next);
	}

	function clearFilters() {
		const next = new URLSearchParams(searchParams);
		next.delete("tag");
		next.delete("category");
		next.delete("uncategorized");
		next.delete("saved");
		setSearchParams(next);
	}

	return (
		<section className="ui-archive">
			<header className="orbit-page-title">
				<h1>{i18n(I18nKey.archive)}<Underline/></h1>
				<p className="ui-muted" aria-live="polite">
					{filteredPosts.length} {i18n(filteredPosts.length === 1 ? I18nKey.postCount : I18nKey.postsCount)}
				</p>
			</header>

			<div className="ui-filter-row orbit-glass" aria-label={i18n(I18nKey.categories)}>
					<button type="button" className="ui-filter-chip saved-filter" aria-pressed={savedOnly} onClick={() => {
						const next = new URLSearchParams(searchParams);
						if (savedOnly) next.delete("saved"); else next.set("saved", "1");
						setSearchParams(next);
					}}><OrbitIcon name="bookmark" size={16}/>{text("我的收藏", "我的收藏", "Saved")}</button>
					<span className="ui-muted">{i18n(I18nKey.categories)}:</span>
					{categories.map((category) => (
						<button
							key={category}
							type="button"
							className="ui-filter-chip"
							aria-pressed={selectedCategories.includes(category)}
							onClick={() => toggleCategory(category)}
						>
							{category}
						</button>
					))}
					<button
						type="button"
						className="ui-filter-chip"
						aria-pressed={uncategorized}
						onClick={toggleUncategorized}
					>
						{i18n(I18nKey.uncategorized)}
					</button>
					{selectedTags.map((tag, index) => (
						<button
							key={`${tag}-${index}`}
							type="button"
							className="ui-filter-chip"
							aria-label={text(`移除标签 ${tag}`, `移除標籤 ${tag}`, `Remove tag ${tag}`)}
							onClick={() => removeTag(index)}
						>
							#{tag} ×
						</button>
					))}
					{(selectedTags.length > 0 || selectedCategories.length > 0 || uncategorized || savedOnly) && (
						<button type="button" className="ui-muted" onClick={clearFilters}>
							{text("清除筛选", "清除篩選", "Clear filters")}
						</button>
					)}
			</div>

			{filteredPosts.length === 0 ? (
				<p className="ui-card ui-muted">{text("没有找到文章。", "找不到文章。", "No posts found.")}</p>
			) : (
				<div className="ui-card ui-archive-list">
					{groups.map((group: PostGroup) => (
						<section className="ui-archive-year" key={group.year}>
							<header className="ui-archive-year-heading">
								<h2>{group.year}</h2>
								<span className="ui-archive-year-marker" aria-hidden="true" />
								<span className="ui-muted">
									{group.posts.length} {i18n(group.posts.length === 1 ? I18nKey.postCount : I18nKey.postsCount)}
								</span>
							</header>
							{group.posts.map((post) => (
								<Link className="ui-archive-entry" key={post.slug} to={post.url} aria-label={post.title}>
									<time dateTime={post.published} className="ui-archive-date ui-muted">
										{post.published.slice(5, 10)}
									</time>
									<span className="ui-archive-timeline" aria-hidden="true">
										<span className="ui-archive-dot" />
									</span>
									<span className="ui-archive-title">{post.title}</span>
									<span className="ui-archive-tags">
										{post.tags.length > 0
											? post.tags.map((tag) => <span key={tag}>#{tag}</span>)
											: <span className="ui-muted">{i18n(I18nKey.noTags)}</span>}
									</span>
								</Link>
							))}
						</section>
					))}
				</div>
			)}
		</section>
	);
}
