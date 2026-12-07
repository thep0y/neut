import { omit } from "solid-js";
import { cn } from "~/utils";
import type { DrawerFooterProps } from "./DrawerFooter.types";

export function DrawerFooter(props: DrawerFooterProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="drawer-footer"
      class={[cn("mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0", props.class)]}
    >
      {props.children}
    </div>
  );
}
