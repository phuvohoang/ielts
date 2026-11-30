import {
  Children,
  isValidElement,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Button as AstryxButton } from "@astryxdesign/core/Button";
import { AppLink, textLabel } from "../astryx/utils";
type Props = ComponentProps<"button"> & {
  asChild?: boolean;
  variant?:
    | "default"
    | "outline"
    | "secondary"
    | "ghost"
    | "destructive"
    | "link";
  size?:
    | "default"
    | "sm"
    | "lg"
    | "xs"
    | "icon"
    | "icon-sm"
    | "icon-xs"
    | "icon-lg";
};
/** Native event/ref compatibility for existing learning forms; paint is Astryx. */
export function Button({
  children,
  asChild,
  variant = "default",
  size = "default",
  disabled,
  title,
  ...props
}: Props) {
  const child = asChild ? Children.only(children) : undefined;
  const link = isValidElement<{
    to?: string;
    href?: string;
    children?: ReactNode;
    onClick?: ComponentProps<"button">["onClick"];
  }>(child)
    ? child
    : undefined;
  const contents = Children.toArray(link?.props.children ?? children);
  const icons = contents.filter(
    (c) =>
      isValidElement<{ "aria-hidden"?: boolean | "true" | "false" }>(c) &&
      (c.props["aria-hidden"] === true || c.props["aria-hidden"] === "true"),
  );
  const visible = contents.filter((c) => !icons.includes(c));
  const label =
    props["aria-label"] ||
    textLabel(link?.props.children ?? children) ||
    title ||
    "Thao tác";
  return (
    <AstryxButton
      {...props}
      label={label}
      tooltip={title}
      isDisabled={disabled}
      variant={
        variant === "default"
          ? "primary"
          : variant === "outline"
            ? "secondary"
            : variant === "link"
              ? "ghost"
              : variant
      }
      size={
        size === "sm" ||
        size === "xs" ||
        size === "icon-sm" ||
        size === "icon-xs"
          ? "sm"
          : size === "lg" || size === "icon-lg"
            ? "lg"
            : "md"
      }
      icon={icons[0]}
      isIconOnly={size.startsWith("icon")}
      href={link?.props.to ?? link?.props.href}
      as={AppLink}
      onClick={props.onClick ?? link?.props.onClick}
    >
      {visible}
    </AstryxButton>
  );
}
