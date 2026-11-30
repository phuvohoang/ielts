import { useState, type ComponentProps } from "react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
type Props = ComponentProps<"input"> & {
  showLabel?: boolean;
  indeterminate?: boolean;
};
export function Input({
  type = "text",
  showLabel = false,
  indeterminate = false,
  value,
  defaultValue,
  onChange,
  disabled,
  readOnly,
  required,
  name,
  autoFocus,
  spellCheck,
  className,
  title,
  autoCapitalize,
  size: _nativeSize,
  ...props
}: Props) {
  const [local, setLocal] = useState(String(defaultValue ?? ""));
  const label = (
    props["aria-label"] ||
    title ||
    props.placeholder ||
    "Câu trả lời"
  ).trim();
  if (type === "checkbox")
    return (
      <CheckboxInput
        {...props}
        label={label}
        value={indeterminate ? "indeterminate" : (props.checked ?? false)}
        isLabelHidden={!showLabel}
        isDisabled={disabled}
        htmlName={name}
        isRequired={required}
        onChange={(_checked, e) => onChange?.(e)}
        className={className}
      />
    );
  return (
    <TextInput
      {...props}
      autoCapitalize={
        autoCapitalize as ComponentProps<typeof TextInput>["autoCapitalize"]
      }
      label={label}
      isLabelHidden
      value={value === undefined ? local : String(value)}
      type={type as "text"}
      onChange={(next, e) => {
        setLocal(next);
        onChange?.(e);
      }}
      isDisabled={disabled}
      isReadOnly={readOnly}
      isRequired={required}
      htmlName={name}
      hasAutoFocus={autoFocus}
      hasSpellCheck={
        spellCheck === undefined
          ? undefined
          : spellCheck === true || spellCheck === "true"
      }
      width="100%"
      containerClassName="min-w-0"
      controlClassName={className}
      status={
        props["aria-invalid"] === true || props["aria-invalid"] === "true"
          ? { type: "error" }
          : undefined
      }
    />
  );
}
