import { omit } from "solid-js";
import type { SidebarSeparatorProps } from "./SidebarSeparator.types";
import { cn } from "~/utils";
import { Separator } from "~/components/separator";

export const SidebarSeparator = (props: SidebarSeparatorProps) => {
  const others = omit(props, "class");

  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      class={[cn("mx-2 w-auto bg-sidebar-border", props.class)]}
      {...others}
    />
  );
};
