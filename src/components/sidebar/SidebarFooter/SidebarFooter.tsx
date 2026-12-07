import { omit } from "solid-js";
import type { SidebarFooterProps } from "./SidebarFooter.types";
import { cn } from "~/utils";

export const SidebarFooter = (props: SidebarFooterProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      class={[cn("flex flex-col gap-2 p-2", props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
