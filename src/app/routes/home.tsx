import { useLoaderData } from "react-router";
import { contentIndex } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";
import { useI18n } from "../../i18n/LocaleProvider";
import { HomeExperience } from "../../features/home3d/HomeExperience";
import { Link } from "../../ui/Link";
export function loader() {
	return {
		projects: contentIndex.projects.slice(0, 3),
		posts: contentIndex.posts.filter((p) => !p.draft).slice(0, 3),
	};
}
export function meta() {
	return pageMeta(
		"Home",
		"Per aspera ad astra. Projects, writing and exploration by Joey0609.",
		"/",
	);
}
export default function Home() {
	const { projects, posts } = useLoaderData<typeof loader>();
	const { text } = useI18n();
	return (
		<>
			<HomeExperience />
			<section id="home-content" className="home3d-content" tabIndex={-1}>
				<h2>{text("精选项目", "精選專案", "Selected projects")}</h2>
				<div className="home3d-cards">
					{projects.map((p) => (
						<Link key={p.url} to={p.url} className="ui-card home3d-card">
							<h3>{p.title}</h3>
							<p>{p.description || p.excerpt}</p>
						</Link>
					))}
				</div>
				<h2>{text("最近的文字", "最近的文字", "Recent writing")}</h2>
				<div className="home3d-cards">
					{posts.map((p) => (
						<Link key={p.url} to={p.url} className="ui-card home3d-card">
							<h3>{p.title}</h3>
							<p>{p.description || p.excerpt}</p>
						</Link>
					))}
				</div>
				<nav className="home3d-links">
					<Link to="/project/">
						{text("所有项目", "所有專案", "All projects")} →
					</Link>
					<Link to="/blogs/">
						{text("所有博客", "所有部落格", "All writing")} →
					</Link>
					<Link to="/about/">{text("关于我", "關於我", "About me")} →</Link>
				</nav>
			</section>
		</>
	);
}
