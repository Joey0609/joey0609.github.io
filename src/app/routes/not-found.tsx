import { Link } from "react-router";
import { pageMeta } from "../../lib/seo";
export function meta() { return [...pageMeta("Page not found"), { name: "robots", content: "noindex" }]; }
export default function NotFoundPage() { return <section className="ui-card ui-empty"><p className="ui-error-code">404</p><h1>Page not found</h1><p>The page may have moved, or the address may be incorrect.</p><Link className="ui-button" to="/">Return home</Link></section>; }
