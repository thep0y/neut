import { omit, createMemo } from "solid-js";
import type { SidebarTriggerProps } from "./SidebarTrigger.types";
import { Button } from "~/components/button";
import { callEventHandler } from "~/utils";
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
        // 先跑用户回调（兼容 Solid 的 [handler, data] 绑定形式），再执行内部切换：
        // 组件暴露 onClick 时必须内部组合，不能互相覆盖。
        callEventHandler(props.onClick, event);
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
