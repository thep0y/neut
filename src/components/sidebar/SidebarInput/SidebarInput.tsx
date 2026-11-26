import { omit, createMemo } from "solid-js";
import type { SidebarInputProps } from "./SidebarInput.types";
import { clsx } from "~/utils";
import { Input } from "~/components/input";

export const SidebarInput = (props: SidebarInputProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      class={[clsx("h-8 w-full bg-background shadow-none", props.class)]}
      {...others()}
    />
  );
};
