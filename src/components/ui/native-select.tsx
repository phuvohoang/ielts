import {
  Children,
  isValidElement,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from "react";
import { Selector } from "@astryxdesign/core/Selector";
import { textLabel } from "../astryx/utils";
type Props = Omit<ComponentProps<"select">, "size"> & {
  size?: "sm" | "default";
};
function optionsOf(
  children: ReactNode,
): { value: string; label: string; disabled?: boolean }[] {
  return Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{
        value?: string | number;
        children?: ReactNode;
        disabled?: boolean;
      }>(child)
    )
      return [];
    if (child.type === "option")
      return [
        {
          value: String(child.props.value ?? textLabel(child.props.children)),
          label: textLabel(child.props.children),
          disabled: child.props.disabled,
        },
      ];
    return optionsOf(child.props.children);
  });
}
/** The legacy name is retained so form state and handlers need no rewrite. */
export function NativeSelect({
  children,
  value,
  defaultValue,
  onChange,
  disabled,
  required,
  name,
  ref,
  size,
  title,
  className,
  ...props
}: Props) {
  const options = optionsOf(children),
    [local, setLocal] = useState(
      String(defaultValue ?? options[0]?.value ?? ""),
    );
  return (
    <Selector
      {...props}
      label={props["aria-label"] || title || "Chọn mục"}
      isLabelHidden
      options={options}
      value={String(value ?? local)}
      width="100%"
      size={size === "sm" ? "sm" : "md"}
      ref={ref as Ref<HTMLButtonElement>}
      isDisabled={disabled}
      isRequired={required}
      htmlName={name}
      containerClassName={className}
      data-option-map={JSON.stringify(
        options.map((o) => ({ value: o.value, label: o.label })),
      )}
      onChange={(next) => {
        if (next === null) return;
        setLocal(next);
        onChange?.({
          target: { value: next },
          currentTarget: { value: next },
        } as ChangeEvent<HTMLSelectElement>);
      }}
    />
  );
}
