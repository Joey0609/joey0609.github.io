import { useLoaderData } from "react-router";
import { Collection } from "../../features/orbit/Collection";
import { contentIndex } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";

export function loader() {
  const items = contentIndex.posts.filter(post => !post.draft && (/^research$/i.test(post.category.trim()) || post.references?.length));
  return { items };
}
export function meta() { return pageMeta("Research", "Research notes and publications by Joey0609.", "/research/"); }
export default function ResearchPage() {
  return <Collection kind="research" {...useLoaderData<typeof loader>()}/>;
}
