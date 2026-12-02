import { omit } from "solid-js";
import { cn } from "~/utils";
import type { TableCellProps } from "./TableCell.types";

export function TableCell(props: TableCellProps) {
  const rest = omit(props, "class");
  return (
    <td
      {...rest}
      data-slot="table-cell"
      class={[
        cn(
          "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
          props.class,
        ),
      ]}
    />
  );
}
