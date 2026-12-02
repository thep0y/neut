import { omit } from "solid-js";
import type { SidebarMenuProps } from "./SidebarMenu.types";
import { cn } from "~/utils";

export const SidebarMenu = (props: SidebarMenuProps) => {
  const others = omit(props, "class");

  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      class={[cn("flex w-full min-w-0 flex-col gap-0", props.class)]}
      {...others}
    />
  );
};
