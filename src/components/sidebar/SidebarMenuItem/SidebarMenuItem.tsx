import { omit } from "solid-js";
import type { SidebarMenuItemProps } from "./SidebarMenuItem.types";
import { cn } from "~/utils";

export const SidebarMenuItem = (props: SidebarMenuItemProps) => {
  const others = omit(props, "class", "children");

  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      class={[cn("group/menu-item relative", props.class)]}
      {...others}
    >
      {props.children}
    </li>
  );
};
