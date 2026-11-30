import { Skeleton as AstryxSkeleton } from "@astryxdesign/core/Skeleton";
import type { ComponentProps } from "react";
export function Skeleton({
  height = "1em",
  ...props
}: ComponentProps<typeof AstryxSkeleton>) {
  return <AstryxSkeleton {...props} height={height} />;
}
