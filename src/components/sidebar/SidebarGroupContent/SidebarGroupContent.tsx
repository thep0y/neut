import { omit } from "solid-js";
import type { SidebarGroupContentProps } from "./SidebarGroupContent.types";
import { cn } from "~/utils";

export const SidebarGroupContent = (props: SidebarGroupContentProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      class={[cn("w-full text-sm", props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
