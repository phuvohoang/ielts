import {
  Table as AstryxTable,
  TableCell as AstryxTableCell,
} from "@astryxdesign/core/Table";
import type { ComponentProps } from "react";
export {
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHeaderCell as TableHead,
} from "@astryxdesign/core/Table";
export function Table(props: ComponentProps<"table">) {
  return <AstryxTable {...props} density="balanced" hasHover />;
}

export function TableCell({
  children,
  scope,
  ...props
}: Omit<ComponentProps<"td">, "color">) {
  return (
    <AstryxTableCell
      {...props}
      scope={scope as "col" | "row" | "colgroup" | "rowgroup" | undefined}
    >
      {children}
    </AstryxTableCell>
  );
}
