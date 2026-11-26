import { omit, createMemo } from "solid-js";
import type { SidebarTriggerProps } from "./SidebarTrigger.types";
import { Button } from "~/components/button";
import { useSidebar } from "../SidebarProvider";
import { PanelLeft, PanelRight } from "@lucide/solid";

export const SidebarTrigger = (props: SidebarTriggerProps) => {
  const { toggleSidebar, open } = useSidebar();
  const others = createMemo(() => ({ ...omit(props, "class", "onClick") }));

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="sm"
      class={[props.class]}
      onClick={(event) => {
        props.onClick?.(event);
        toggleSidebar();
      }}
      icon={
        open() ? (
          <PanelLeft class="cn-rtl-flip" />
        ) : (
          <PanelRight class="cn-rtl-flip" />
        )
      }
      {...others()}
    />
  );
};
