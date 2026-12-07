import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import type { SidebarMenuSubButtonProps } from "./SidebarMenuSubButton.types";
import { cn, dataBoolean } from "~/utils";

export const SidebarMenuSubButton = <T extends ValidComponent = "a">(
  props: SidebarMenuSubButtonProps<T>,
) => {
  const component = () =>
    (props as { component?: ValidComponent }).component ?? "a";
  const isActive = () => props.isActive ?? false;
  const size = () => props.size ?? "md";

  const others = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "isActive",
    "size",
    "class",
    "children",
  );
  const Component = dynamic(component);

  return (
    <Component
      data-slot="sidebar-menu-sub-button"
      data-sidebar="menu-sub-button"
      data-size={size()}
      data-active={dataBoolean(isActive())}
      class={[
        cn(
          "flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </Component>
  );
};
