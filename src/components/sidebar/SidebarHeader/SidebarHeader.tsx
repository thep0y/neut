import { omit } from "solid-js";
import type { SidebarHeaderProps } from "./SidebarHeader.types";
import { cn } from "~/utils";

export const SidebarHeader = (props: SidebarHeaderProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      class={[cn("flex flex-col gap-2 p-2", props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
