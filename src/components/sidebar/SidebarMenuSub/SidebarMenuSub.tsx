import { omit, createMemo } from "solid-js";
import type { SidebarMenuSubProps } from "./SidebarMenuSub.types";
import { clsx } from "~/utils";

export const SidebarMenuSub = (props: SidebarMenuSubProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      class={[
        clsx(
          "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden",
          props.class,
        ),
      ]}
      {...others()}
    />
  );
};
