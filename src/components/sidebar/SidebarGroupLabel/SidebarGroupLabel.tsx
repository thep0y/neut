import { omit } from "solid-js";
import type { SidebarGroupLabelProps } from "./SidebarGroupLabel.types";
import { cn } from "~/utils";
import { dynamic, type ValidComponent } from "@solidjs/web";

export const SidebarGroupLabel = <T extends ValidComponent = "div">(
  props: SidebarGroupLabelProps<T>,
) => {
  const component = () =>
    (props as { component?: ValidComponent }).component ?? "div";

  const others = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "class",
    "children",
  );
  const Component = dynamic(component);

  return (
    <Component
      data-slot="sidebar-group-label"
      data-sidebar="group-label"
      class={[
        cn(
          "flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </Component>
  );
};
