import { Link, useLoaderData } from "react-router";
import { HomeIntro } from "../../features/intro/HomeIntro";
import { contentIndex } from "../../lib/content.server";
import { PostCard } from "../../ui/PostCard";
import { useI18n } from "../../i18n/LocaleProvider";
import { pageMeta } from "../../lib/seo";

export function loader() {
	return {
		projects: contentIndex.projects.slice(0, 2),
		posts: contentIndex.posts.filter((post) => !post.draft).slice(0, 3),
	};
}

export function meta() {
	return pageMeta("Home", undefined, "/");
}

export default function HomePage() {
	const { projects, posts } = useLoaderData<typeof loader>();
	const { text } = useI18n();
	return <>
		<HomeIntro />
		<div className="ui-home-content" id="home-content" tabIndex={-1}>
			<section className="ui-home-section" aria-labelledby="home-projects-title">
				<div className="ui-home-section-heading">
					<h2 id="home-projects-title">{text("精选项目", "精選專案", "Selected projects")}</h2>
					<Link to="/project/">{text("查看全部", "查看全部", "View all")} →</Link>
				</div>
				<div className="ui-post-list">{projects.map((project) => <PostCard key={project.slug} post={project} />)}</div>
			</section>
			<section className="ui-home-section" aria-labelledby="home-blogs-title">
				<div className="ui-home-section-heading">
					<h2 id="home-blogs-title">{text("最新文章", "最新文章", "Latest posts")}</h2>
					<Link to="/blogs/">{text("查看全部", "查看全部", "View all")} →</Link>
				</div>
				<div className="ui-post-list">{posts.map((post) => <PostCard key={post.slug} post={post} />)}</div>
			</section>
		</div>
	</>;
}
