import { omit, createMemo } from "solid-js";
import type { SidebarFooterProps } from "./SidebarFooter.types";
import { clsx } from "~/utils";

export const SidebarFooter = (props: SidebarFooterProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      class={[clsx("flex flex-col gap-2 p-2", props.class)]}
      {...others()}
    />
  );
};
