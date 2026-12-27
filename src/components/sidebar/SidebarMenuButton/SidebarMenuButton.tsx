import { Show, omit } from "solid-js";
import type { ValidComponent } from "@solidjs/web";
import type { SidebarMenuButtonProps } from "./SidebarMenuButton.types";
import { cn } from "~/utils";
import { useSidebar } from "../SidebarProvider";
import { sidebarMenuButtonVariants } from "./SidebarMenuButton.styles";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/tooltip";

export const SidebarMenuButton = <T extends ValidComponent = "button">(
  props: SidebarMenuButtonProps<T>,
) => {
  const { isMobile, state } = useSidebar();

  const component = () =>
    (props as { component?: ValidComponent }).component ?? "button";
  const isActive = () => props.isActive ?? false;
  const variant = () => props.variant ?? "ghost";
  const size = () => props.size ?? "md";
  const type = () => (component() === "button" ? "button" : undefined);

  const others = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "isActive",
    "variant",
    "size",
    "tooltip",
    "class",
  );

  return (
    <Tooltip disabled={!props.tooltip || state() !== "collapsed" || isMobile()}>
      <TooltipTrigger
        component={component()}
        data-slot="sidebar-menu-button"
        data-sidebar="menu-button"
        data-size={size()}
        data-active={isActive() ? "" : undefined}
        type={type()}
        class={[
          cn(
            sidebarMenuButtonVariants({
              variant: variant(),
              size: size(),
            }),
            props.class,
          ),
        ]}
        {...others}
      />
      <Show when={props.tooltip}>
        <TooltipContent
          side="right"
          align="center"
          {...(typeof props.tooltip === "string"
            ? { children: props.tooltip }
            : props.tooltip)}
        />
      </Show>
    </Tooltip>
  );
};
