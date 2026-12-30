import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { Reading } from "../../features/orbit/Reading";
import { getPost } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";

export function loader({ params }: LoaderFunctionArgs) {
  const post = getPost(params["*"] || "");
  if (!post) throw new Response("Not found", { status: 404 });
  return { post };
}
export const meta: MetaFunction<typeof loader> = ({ loaderData }) => loaderData ? pageMeta(loaderData.post.title, loaderData.post.description, loaderData.post.url, true) : pageMeta("Not found");

export default function PostPage() {
  const { post } = useLoaderData<typeof loader>();
  return <Reading key={post.url} post={post}/>;
}
