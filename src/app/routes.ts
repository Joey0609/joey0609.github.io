import { index, route, type RouteConfig } from "@react-router/dev/routes";
import contentIndex from "../generated/content-index.json";
import { PAGE_SIZE } from "../constants/constants";

export default [
  index("routes/about.tsx"),
  route("blogs", "routes/blogs.tsx"),
  ...(contentIndex.posts.length > PAGE_SIZE ? [route("blogs/page/:page", "routes/blogs.tsx", { id: "paginated-blogs" })] : []),
  route("project", "routes/projects.tsx"),
  ...(contentIndex.projects?.length > PAGE_SIZE ? [route("project/page/:page", "routes/projects.tsx", { id: "paginated-projects" })] : []),
  ...(contentIndex.projects?.length ? [route("project/*", "routes/project.tsx")] : []),
  route("posts/*", "routes/post.tsx"),
  route("archive", "routes/archive.tsx"),
  route("about", "routes/about.tsx", { id: "about-alias" }),
  route("404", "routes/not-found.tsx"),
  route("*", "routes/not-found.tsx", { id: "not-found" }),
] satisfies RouteConfig;
