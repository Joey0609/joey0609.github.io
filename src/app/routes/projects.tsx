import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { contentIndex } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";
import { paginate } from "../../lib/paginate";
import { Collection } from "../../features/orbit/Collection";

export function loader({ params }: LoaderFunctionArgs) {
  return paginate(contentIndex.projects, params.page);
}
export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
  const page = loaderData?.page || 1;
  return pageMeta(page > 1 ? `Projects · Page ${page}` : "Projects", undefined, page > 1 ? `/project/page/${page}/` : "/project/");
};
export default function ProjectsPage() {
  return <Collection kind="project" {...useLoaderData<typeof loader>()}/>;
}
