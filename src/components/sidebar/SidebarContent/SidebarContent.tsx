import { omit } from "solid-js";
import type { SidebarContentProps } from "./SidebarContent.types";
import { cn } from "~/utils";

export const SidebarContent = (props: SidebarContentProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      class={[
        cn(
          "no-scrollbar flex min-h-0 flex-1 flex-col gap-0 overflow-auto group-data-[collapsible=icon]:overflow-hidden",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};
