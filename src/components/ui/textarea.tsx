import { useState, type ComponentProps } from "react";
import { TextArea as AstryxTextarea } from "@astryxdesign/core/TextArea";
export function Textarea({
  value,
  defaultValue,
  onChange,
  disabled,
  readOnly,
  required,
  name,
  autoFocus,
  spellCheck,
  maxLength,
  title,
  className,
  autoCapitalize,
  ...props
}: ComponentProps<"textarea">) {
  const [local, setLocal] = useState(String(defaultValue ?? ""));
  return (
    <AstryxTextarea
      {...props}
      autoCapitalize={
        autoCapitalize as ComponentProps<
          typeof AstryxTextarea
        >["autoCapitalize"]
      }
      label={props["aria-label"] || title || props.placeholder || "Câu trả lời"}
      isLabelHidden
      value={value === undefined ? local : String(value)}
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
      htmlMaxLength={maxLength}
      width="100%"
      containerClassName="min-w-0"
      controlClassName={className}
    />
  );
}
