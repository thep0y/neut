import { omit } from "solid-js";
import { cn } from "~/utils";
import type { DrawerHeaderProps } from "./DrawerHeader.types";

export function DrawerHeader(props: DrawerHeaderProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="drawer-header"
      class={[
        cn(
          "flex shrink-0 flex-col gap-0.5 p-4 pb-0 group-data-[swipe-axis=y]/drawer-popup:text-center md:text-left",
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
}
