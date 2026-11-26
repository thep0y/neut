import { omit, createMemo } from "solid-js";
import type { SidebarMenuProps } from "./SidebarMenu.types";
import { clsx } from "~/utils";

export const SidebarMenu = (props: SidebarMenuProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      class={[clsx("flex w-full min-w-0 flex-col gap-0", props.class)]}
      {...others()}
    />
  );
};
