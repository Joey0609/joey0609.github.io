import fs from "node:fs";
import path from "node:path";
import type { CompiledPost, CompiledProject, ContentIndex } from "./content-types";
import index from "../generated/content-index.json";

const generated = path.resolve("src/generated");
export const contentIndex = index as ContentIndex;

export function getPost(slug: string): CompiledPost | undefined {
  const meta = contentIndex.posts.find(post => post.slug === slug.replace(/\/$/, ""));
  return meta ? JSON.parse(fs.readFileSync(path.join(generated, meta.contentFile), "utf8")) : undefined;
}

export function getProject(slug: string): CompiledProject | undefined {
	const normalized = slug.replace(/^\/+|\/+$/g, "");
	const meta = contentIndex.projects.find(project => project.slug === normalized);
	return meta ? JSON.parse(fs.readFileSync(path.join(generated, meta.contentFile), "utf8")) : undefined;
}

export function getAbout(): Pick<CompiledPost, "html" | "headings"> {
  return JSON.parse(fs.readFileSync(path.join(generated, contentIndex.about.contentFile), "utf8"));
}
