import { forwardRef } from "react";
import { Link as RouterLink, type LinkProps } from "react-router";

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(props, ref) {
  return <RouterLink ref={ref} viewTransition {...props} />;
});

export function postTransitionName(slug: string) {
  return `post-title-${Array.from(slug).map(character => character.codePointAt(0)!.toString(16)).join("-")}`;
}
