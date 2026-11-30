import { Banner } from "@astryxdesign/core/Banner";
import { Text } from "./typography";
import { VStack } from "@astryxdesign/core/VStack";
import type { HTMLAttributes, ReactNode } from "react";
/** Semantic messages, never count badges, for grading and import statuses. */
export function Badge({
  children,
  variant = "default",
  ...props
}: Omit<HTMLAttributes<HTMLSpanElement>, "color"> & { variant?: string }) {
  const status = variant.includes("success")
    ? "success"
    : variant.includes("destructive")
      ? "error"
      : variant.includes("warning")
        ? "warning"
        : undefined;
  return (
    <Text
      {...props}
      type="supporting"
      weight="semibold"
      data-status={status}
      className={["feedback-status", props.className].filter(Boolean).join(" ")}
    >
      {children}
    </Text>
  );
}
export function Alert({
  children,
  variant,
  ...props
}: HTMLAttributes<HTMLDivElement> & { variant?: string }) {
  return (
    <Banner
      {...props}
      role={props.role ?? "alert"}
      status={variant === "destructive" ? "error" : "info"}
      title={children}
      collapsible={false}
    />
  );
}
export function AlertTitle({
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <Text {...props} color="primary" weight="semibold">
      {children}
    </Text>
  );
}
export function AlertDescription({
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children?: ReactNode }) {
  return (
    <VStack {...props} gap={2}>
      {children}
    </VStack>
  );
}
