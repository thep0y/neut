import { Show, omit, merge } from "solid-js";
import type { ValidComponent } from "@solidjs/web";
import type { SidebarMenuButtonProps } from "./SidebarMenuButton.types";
import { clsx, dataBoolean } from "~/utils";
import { useSidebar } from "../SidebarProvider";
import { sidebarMenuButtonVariants } from "./SidebarMenuButton.styles";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/tooltip";

export const SidebarMenuButton = <T extends ValidComponent = "button">(
  props: SidebarMenuButtonProps<T>,
) => {
  const { isMobile, state } = useSidebar();

  const merged = merge(
    {
      isActive: false,
      variant: "ghost",
      size: "md",
      component: "button",
    } as const,
    props,
  );

  const others = omit(
    merged,
    "component",
    "isActive",
    "variant",
    "size",
    "tooltip",
    "class",
  );

  return (
    <Tooltip disabled={!merged.tooltip}>
      <TooltipTrigger
        component={merged.component as ValidComponent}
        data-slot="sidebar-menu-button"
        data-sidebar="menu-button"
        data-size={merged.size}
        data-active={dataBoolean(merged.isActive)}
        class={[
          clsx(
            sidebarMenuButtonVariants({
              variant: merged.variant,
              size: merged.size,
            }),
            merged.class,
          ),
        ]}
        {...others}
      />
      <Show when={merged.tooltip}>
        <TooltipContent
          side="right"
          align="center"
          hidden={state() !== "collapsed" || isMobile()}
          {...(typeof merged.tooltip === "string"
            ? { children: merged.tooltip }
            : merged.tooltip)}
        />
      </Show>
    </Tooltip>
  );
};
