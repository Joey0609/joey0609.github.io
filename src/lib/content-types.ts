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
}

export interface CompiledPost extends PostSummary {
  html: string;
  rssHtml: string;
  headings: Heading[];
}

export interface ContentIndex {
  posts: PostSummary[];
  about: { title: string; contentFile: string };
  profileImage?: ImageAsset;
  bannerImage?: ImageAsset;
  routes: string[];
}
