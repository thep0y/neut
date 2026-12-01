import { omit } from "solid-js";
import { clsx } from "~/utils";
import type { TableCaptionProps } from "./TableCaption.types";

export function TableCaption(props: TableCaptionProps) {
  const rest = omit(props, "class");
  return (
    <caption
      {...rest}
      data-slot="table-caption"
      class={[clsx("mt-4 text-sm text-muted-foreground", props.class)]}
    />
  );
}
