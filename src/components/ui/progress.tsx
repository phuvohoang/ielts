import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { ComponentProps } from "react";
export function Progress({
  value,
  ...props
}: Omit<ComponentProps<typeof ProgressBar>, "label">) {
  return (
    <ProgressBar
      {...props}
      label={props["aria-label"] || "Tiến độ"}
      isLabelHidden
      value={value ?? 0}
    />
  );
}
