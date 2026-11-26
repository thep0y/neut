import { omit, createMemo } from "solid-js";
import type { SidebarSeparatorProps } from "./SidebarSeparator.types";
import { clsx } from "~/utils";
import { Separator } from "~/components/separator";

export const SidebarSeparator = (props: SidebarSeparatorProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      class={[clsx("mx-2 w-auto bg-sidebar-border", props.class)]}
      {...others()}
    />
  );
};
