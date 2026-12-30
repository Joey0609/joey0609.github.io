import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { contentIndex } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";
import { paginate } from "../../lib/paginate";
import { Collection } from "../../features/orbit/Collection";

export function loader({ params }: LoaderFunctionArgs) {
  return paginate(contentIndex.posts, params.page);
}
export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
  const page = loaderData?.page || 1;
  return pageMeta(page > 1 ? `Blogs · Page ${page}` : "Blogs", undefined, page > 1 ? `/blogs/page/${page}/` : "/blogs/");
};
export default function BlogsPage() {
  return <Collection kind="blogs" {...useLoaderData<typeof loader>()}/>;
}
