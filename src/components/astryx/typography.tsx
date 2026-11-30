import { Text as AstryxText } from "@astryxdesign/core/Text";
import { Heading as AstryxHeading } from "@astryxdesign/core/Heading";
import type { ComponentProps, HTMLAttributes } from "react";
/** Preserve bilingual content language annotations on the rendered elements. */
export function Text(
  props: ComponentProps<typeof AstryxText> &
    Pick<HTMLAttributes<HTMLElement>, "lang" | "title">,
) {
  return <AstryxText {...props} />;
}
export function Heading(
  props: ComponentProps<typeof AstryxHeading> &
    Pick<HTMLAttributes<HTMLElement>, "lang">,
) {
  return <AstryxHeading {...props} />;
}
