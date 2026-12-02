import { omit } from "solid-js";
import { cn } from "~/utils";
import type { TableHeaderProps } from "./TableHeader.types";

export function TableHeader(props: TableHeaderProps) {
  const rest = omit(props, "class");
  return (
    <thead
      {...rest}
      data-slot="table-header"
      class={[cn("[&_tr]:border-b", props.class)]}
    />
  );
}
