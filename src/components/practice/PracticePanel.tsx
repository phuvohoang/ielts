import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { Section } from "@astryxdesign/core/Section";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "../astryx/typography";
import { Text } from "../astryx/typography";
import { Skeleton } from "@astryxdesign/core/Skeleton";
type Props = HTMLAttributes<HTMLDivElement> & {
  description?: ReactNode;
  accessory?: ReactNode;
  titleId?: string;
};
export const PracticePanel = forwardRef<HTMLDivElement, Props>(
  function PracticePanel(
    { children, title, description, accessory, titleId, className, ...props },
    ref,
  ) {
    return (
      <Section
        {...props}
        ref={ref}
        variant="section"
        className={["practice-panel border-gradient", className]
          .filter(Boolean)
          .join(" ")}
        role={
          props.role ??
          (props["aria-label"] || props["aria-labelledby"]
            ? "region"
            : undefined)
        }
      >
        <VStack gap={4}>
          {title && (
            <HStack gap={3} justify="between" wrap="wrap">
              <VStack gap={1}>
                <Heading level={2} id={titleId}>
                  {title}
                </Heading>
                {description && (
                  <Text as="p" color="secondary">
                    {description}
                  </Text>
                )}
              </VStack>
              {accessory}
            </HStack>
          )}
          <VStack gap={4} className="practice-panel-body">
            {children}
          </VStack>
        </VStack>
      </Section>
    );
  },
);
export function PracticeLoading({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <PracticePanel title={title} role="status" aria-busy="true">
      <Text as="p">{children}</Text>
      <VStack gap={3} aria-hidden="true">
        <Skeleton height="1em" width="65%" />
        <Skeleton height="1em" />
      </VStack>
    </PracticePanel>
  );
}
