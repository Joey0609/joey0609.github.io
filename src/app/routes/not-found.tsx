import { Link } from "react-router";
import { pageMeta } from "../../lib/seo";
import { useI18n } from "../../i18n/LocaleProvider";
export function meta() { return [...pageMeta("Page not found"), { name: "robots", content: "noindex" }]; }
export default function NotFoundPage() { const { text } = useI18n(); return <section className="ui-card ui-empty"><p className="ui-error-code">404</p><h1>{text("页面未找到", "找不到頁面", "Page not found")}</h1><p>{text("页面可能已移动，或地址有误。", "頁面可能已移動，或網址有誤。", "The page may have moved, or the address may be incorrect.")}</p><Link className="ui-button" to="/">{text("返回首页", "返回首頁", "Return home")}</Link></section>; }
