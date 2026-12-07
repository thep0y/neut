import { omit } from "solid-js";
import type { SidebarMenuSubProps } from "./SidebarMenuSub.types";
import { cn } from "~/utils";

export const SidebarMenuSub = (props: SidebarMenuSubProps) => {
  const others = omit(props, "class", "children");

  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      class={[
        cn(
          "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </ul>
  );
};
