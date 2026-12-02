import { omit } from "solid-js";
import { cn } from "~/utils";
import type { TableFooterProps } from "./TableFooter.types";

export function TableFooter(props: TableFooterProps) {
  const rest = omit(props, "class");
  return (
    <tfoot
      {...rest}
      data-slot="table-footer"
      class={[
        cn(
          "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
          props.class,
        ),
      ]}
    />
  );
}
