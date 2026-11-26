import { omit, createMemo } from "solid-js";
import type { SidebarHeaderProps } from "./SidebarHeader.types";
import { clsx } from "~/utils";

export const SidebarHeader = (props: SidebarHeaderProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      class={[clsx("flex flex-col gap-2 p-2", props.class)]}
      {...others()}
    />
  );
};
