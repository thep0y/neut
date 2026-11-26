import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { TableBodyProps } from "./TableBody.types";

export function TableBody(props: TableBodyProps) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <tbody
      {...rest()}
      data-slot="table-body"
      class={[clsx("[&_tr:last-child]:border-0", props.class)]}
    />
  );
}
