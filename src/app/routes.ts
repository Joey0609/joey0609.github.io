import { index, route, type RouteConfig } from "@react-router/dev/routes";
import contentIndex from "../generated/content-index.json";
import buildMode from "../generated/build-mode.json";
import { PAGE_SIZE } from "../constants/constants";

export default [
  index("routes/home.tsx"),
  route("blogs", "routes/blogs.tsx"),
  ...(buildMode.development || contentIndex.posts.length > PAGE_SIZE ? [route("blogs/page/:page", "routes/blogs.tsx", { id: "paginated-blogs" })] : []),
  route("project", "routes/projects.tsx"),
  ...(buildMode.development || contentIndex.projects.length > PAGE_SIZE ? [route("project/page/:page", "routes/projects.tsx", { id: "paginated-projects" })] : []),
  ...(buildMode.development || contentIndex.projects.length ? [route("project/*", "routes/project.tsx")] : []),
  route("posts/*", "routes/post.tsx"),
  route("archive", "routes/archive.tsx"),
  route("research", "routes/research.tsx"),
  route("about", "routes/about.tsx"),
  route("404", "routes/not-found.tsx"),
  route("*", "routes/not-found.tsx", { id: "not-found" }),
] satisfies RouteConfig;
