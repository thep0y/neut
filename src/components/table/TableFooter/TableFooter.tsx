import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { TableFooterProps } from "./TableFooter.types";

export function TableFooter(props: TableFooterProps) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <tfoot
      {...rest()}
      data-slot="table-footer"
      class={[
        clsx(
          "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
          props.class,
        ),
      ]}
    />
  );
}
