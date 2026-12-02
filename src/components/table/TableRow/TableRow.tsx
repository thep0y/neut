import { omit } from "solid-js";
import { cn } from "~/utils";
import type { TableRowProps } from "./TableRow.types";

export function TableRow(props: TableRowProps) {
  const rest = omit(props, "class");
  return (
    <tr
      {...rest}
      data-slot="table-row"
      class={[
        cn(
          "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
          props.class,
        ),
      ]}
    />
  );
}
