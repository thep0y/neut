import { omit, createMemo } from "solid-js";
import type { SidebarMenuSubItemProps } from "./SidebarMenuSubItem.types";
import { clsx } from "~/utils";

export const SidebarMenuSubItem = (props: SidebarMenuSubItemProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      class={[clsx("group/menu-sub-item relative", props.class)]}
      {...others()}
    />
  );
};
