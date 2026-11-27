import { Show, omit, createMemo, merge } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import type { SidebarMenuButtonProps } from "./SidebarMenuButton.types";
import { clsx } from "~/utils";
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

  const others = createMemo(() => ({
    ...omit(
      merged,
      "component",
      "isActive",
      "variant",
      "size",
      "tooltip",
      "class",
    ),
  }));
  const Component = dynamic(() => merged.component as ValidComponent);

  return (
    <Show
      when={merged.tooltip}
      fallback={
        <Component
          data-slot="sidebar-menu-button"
          data-sidebar="menu-button"
          data-size={merged.size}
          data-active={
            merged.isActive === undefined
              ? undefined
              : merged.isActive
                ? "true"
                : "false"
          }
          class={[
            clsx(
              sidebarMenuButtonVariants({
                variant: merged.variant,
                size: merged.size,
              }),
              merged.class,
            ),
          ]}
          {...others()}
        />
      }
    >
      <Tooltip>
        <TooltipTrigger
          component={merged.component as ValidComponent}
          data-slot="sidebar-menu-button"
          data-sidebar="menu-button"
          data-size={merged.size}
          data-active={
            merged.isActive === undefined
              ? undefined
              : merged.isActive
                ? "true"
                : "false"
          }
          class={[
            clsx(
              sidebarMenuButtonVariants({
                variant: merged.variant,
                size: merged.size,
              }),
              merged.class,
            ),
          ]}
          {...others()}
        />
        <TooltipContent
          side="right"
          align="center"
          hidden={state() !== "collapsed" || isMobile()}
          {...(typeof merged.tooltip === "string"
            ? { children: merged.tooltip }
            : merged.tooltip)}
        />
      </Tooltip>
    </Show>
  );
};
