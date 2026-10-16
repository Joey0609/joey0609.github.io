import { forwardRef } from "react";
import { Link as RouterLink, useLocation, useResolvedPath, type LinkProps } from "react-router";

// 侧栏切换使用真实布局动画，避免浏览器旧快照盖在收缩中的侧栏上。
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(props, ref) {
  const location = useLocation();
  const target = useResolvedPath(props.to, { relative: props.relative });
  const changesSidebar = /^\/project(?:\/|$)/.test(location.pathname) !== /^\/project(?:\/|$)/.test(target.pathname);
  return <RouterLink ref={ref} {...props} viewTransition={!changesSidebar && (props.viewTransition ?? true)} />;
});

export function postTransitionName(slug: string) {
  return `post-title-${Array.from(slug).map(character => character.codePointAt(0)!.toString(16)).join("-")}`;
}
