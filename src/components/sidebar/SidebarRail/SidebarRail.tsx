import { omit, createMemo } from "solid-js";
import type { SidebarRailProps } from "./SidebarRail.types";
import { callEventHandler, clsx } from "~/utils";
import { useSidebar } from "../SidebarProvider";

export const SidebarRail = (props: SidebarRailProps) => {
  const { toggleSidebar } = useSidebar();

  const others = createMemo(() => ({ ...omit(props, "class", "onClick") }));

  return (
    <button
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label="Toggle Sidebar"
      tabindex={-1}
      onClick={(event) => {
        callEventHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        toggleSidebar();
      }}
      title="Toggle Sidebar"
      class={[
        clsx(
          "absolute inset-y-0 z-20 hidden w-4 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:inset-s-1/2 after:w-0.5 hover:after:bg-sidebar-border sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
          "in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize",
          "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize",
          "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
          "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
          "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
          props.class,
        ),
      ]}
      {...others()}
    />
  );
};
