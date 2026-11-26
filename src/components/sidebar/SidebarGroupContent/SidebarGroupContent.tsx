import { omit, createMemo } from "solid-js";
import type { SidebarGroupContentProps } from "./SidebarGroupContent.types";
import { clsx } from "~/utils";

export const SidebarGroupContent = (props: SidebarGroupContentProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      class={[clsx("w-full text-sm", props.class)]}
      {...others()}
    />
  );
};
