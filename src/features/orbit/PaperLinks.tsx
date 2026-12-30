import type { PostSummary } from "../../lib/content-types";
import { OrbitIcon } from "./OrbitIcon";

export function PaperLinks({ post }: { post: PostSummary }) {
  if (!post.references?.length) return null;
  return <div className="paper-links">{post.references.map(ref => <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer" title={ref.label}>
    {ref.source}<OrbitIcon name="go" size={15}/>
  </a>)}</div>;
}
