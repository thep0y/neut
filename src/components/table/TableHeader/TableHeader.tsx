import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { TableHeaderProps } from "./TableHeader.types";

export function TableHeader(props: TableHeaderProps) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <thead
      {...rest()}
      data-slot="table-header"
      class={[clsx("[&_tr]:border-b", props.class)]}
    />
  );
}
