import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { Reading } from "../../features/orbit/Reading";
import { getProject } from "../../lib/content.server";
import { pageMeta } from "../../lib/seo";

export function loader({ params }: LoaderFunctionArgs) {
  const project = getProject(params["*"] || "");
  if (!project) throw new Response("Not found", { status: 404 });
  return { project };
}
export const meta: MetaFunction<typeof loader> = ({ loaderData }) => loaderData ? pageMeta(loaderData.project.title, loaderData.project.description, loaderData.project.url, true) : pageMeta("Not found");

export default function ProjectPage() {
  const { project } = useLoaderData<typeof loader>();
  return <Reading key={project.url} post={project}/>;
}
