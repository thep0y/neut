import { omit, createMemo } from "solid-js";
import type { SidebarMenuItemProps } from "./SidebarMenuItem.types";
import { clsx } from "~/utils";

export const SidebarMenuItem = (props: SidebarMenuItemProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      class={[clsx("group/menu-item relative", props.class)]}
      {...others()}
    />
  );
};
