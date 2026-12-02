import { omit } from "solid-js";
import type { SidebarInputProps } from "./SidebarInput.types";
import { cn } from "~/utils";
import { Input } from "~/components/input";

export const SidebarInput = (props: SidebarInputProps) => {
  const others = omit(props, "class");

  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      class={[cn("h-8 w-full bg-background shadow-none", props.class)]}
      {...others}
    />
  );
};
