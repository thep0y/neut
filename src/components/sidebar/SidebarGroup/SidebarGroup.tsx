import { omit } from "solid-js";
import type { SidebarGroupProps } from "./SidebarGroup.types";
import { cn } from "~/utils";

export const SidebarGroup = (props: SidebarGroupProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      class={[cn("relative flex w-full min-w-0 flex-col p-2", props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
