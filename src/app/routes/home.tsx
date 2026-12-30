import { useLayoutEffect } from "react";
import { useLoaderData, useLocation, useNavigate } from "react-router";
import { OrbitHome } from "../../features/orbit/OrbitHome";
import { contentIndex, getAbout } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";

export function loader() {
  const projects = contentIndex.projects.filter(project => !project.draft && project.featured)
    .sort((a, b) => a.featured!.order - b.featured!.order).slice(0, 3);
  return {
    projects,
    latest: contentIndex.posts.find(post => !post.draft),
    aboutAnchors: getAbout().headings.map(heading => heading.slug),
  };
}

export function meta() { return pageMeta(); }

export default function HomePage() {
  const { projects, latest, aboutAnchors } = useLoaderData<typeof loader>();
  const { hash } = useLocation();
  const navigate = useNavigate();
  useLayoutEffect(() => {
    // Keep old, heading-based links from the former About landing page working.
    if (!hash) return;
    let id = hash.slice(1);
    try { id = decodeURIComponent(id); } catch { return; }
    if (aboutAnchors.includes(id)) void navigate(`/about/${hash}`, { replace: true });
  }, [hash, aboutAnchors, navigate]);
  return <OrbitHome projects={projects} latest={latest}/>;
}
