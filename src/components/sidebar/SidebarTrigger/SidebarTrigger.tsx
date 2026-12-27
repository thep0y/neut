import { omit } from "solid-js";
import type { SidebarTriggerProps } from "./SidebarTrigger.types";
import { Button } from "~/components/button";
import { callEventHandler } from "~/utils";
import { useSidebar } from "../SidebarProvider";
import { PanelLeft, PanelRight } from "@lucide/solid";

export const SidebarTrigger = (props: SidebarTriggerProps) => {
  const { toggleSidebar, open, isMobile, openMobile } = useSidebar();
  const expanded = () => (isMobile() ? openMobile() : open());
  const others = omit(props, "class", "onClick", "aria-label");

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      aria-label={props["aria-label"] ?? "Toggle sidebar"}
      variant="ghost"
      size="sm"
      class={[props.class]}
      onClick={(event) => {
        // 用户回调优先；preventDefault 表示调用方自行处理，不能再切换。
        callEventHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        toggleSidebar();
      }}
      icon={
        expanded() ? (
          <PanelLeft class="cn-rtl-flip" />
        ) : (
          <PanelRight class="cn-rtl-flip" />
        )
      }
      {...others}
    />
  );
};
