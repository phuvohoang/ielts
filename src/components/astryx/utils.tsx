import {
  Children,
  isValidElement,
  type ReactNode,
  forwardRef,
  type AnchorHTMLAttributes,
} from "react";
import { Link as RouterLink } from "react-router-dom";
export function textLabel(value: ReactNode): string {
  return Children.toArray(value)
    .map((child) =>
      typeof child === "string" || typeof child === "number"
        ? String(child)
        : isValidElement<{ children?: ReactNode }>(child)
          ? textLabel(child.props.children)
          : "",
    )
    .join("")
    .trim();
}
/** Keeps Astryx links inside the existing BrowserRouter/HashRouter. */
export const AppLink = forwardRef<
  HTMLAnchorElement,
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }
>(function AppLink({ href, ...props }, ref) {
  return /^(https?:|mailto:|tel:|#)/.test(href) ? (
    <a ref={ref} href={href} {...props} />
  ) : (
    <RouterLink ref={ref} to={href} {...props} />
  );
});
