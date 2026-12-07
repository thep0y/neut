import { omit } from "solid-js";
import type { SidebarMenuSubItemProps } from "./SidebarMenuSubItem.types";
import { cn } from "~/utils";

export const SidebarMenuSubItem = (props: SidebarMenuSubItemProps) => {
  const others = omit(props, "class", "children");

  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      class={[cn("group/menu-sub-item relative", props.class)]}
      {...others}
    >
      {props.children}
    </li>
  );
};
