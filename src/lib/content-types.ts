export interface ImageAsset {
  src: string;
  originalSrc?: string;
  width?: number;
  height?: number;
}

export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

export interface PostSummary {
  slug: string;
  url: string;
  title: string;
  published: string;
  updated?: string;
  description: string;
  excerpt: string;
  tags: string[];
  category: string;
  lang: string;
  draft: boolean;
  image: string;
  showCover: boolean;
  cover?: ImageAsset;
  words: number;
  minutes: number;
  source: string;
  contentFile: string;
  prevSlug?: string;
  prevTitle?: string;
  nextSlug?: string;
  nextTitle?: string;
  projectLinks?: ProjectLink[];
  projectStats?: ProjectStat[];
  featured?: {
    order: number;
    title?: string;
    label?: string;
    brief?: string;
    artwork?: string;
    icon?: "adjust" | "globe" | "rocket";
    stars?: number;
  };
  references?: { label: string; url: string; source: "DOI" | "IEEE Xplore" }[];
}

export interface ProjectLink {
  label: string;
  url: string;
  icon: "github" | "website";
}

export interface ProjectStat {
  label: string;
  value?: string;
  sourceUrl?: string;
  valuePath?: string;
}

export interface CompiledPost extends PostSummary {
  html: string;
  rssHtml: string;
  headings: Heading[];
}

// 项目独立存储和路由；标签与分类固定为空以便复用文章卡片展示类型。
export type ProjectSummary = PostSummary;
export interface CompiledProject extends ProjectSummary {
	html: string;
	headings: Heading[];
}

export interface ContentIndex {
  posts: PostSummary[];
  projects: ProjectSummary[];
  about: { title: string; contentFile: string };
  profileImage?: ImageAsset;
  bannerImage?: ImageAsset;
  routes: string[];
}
