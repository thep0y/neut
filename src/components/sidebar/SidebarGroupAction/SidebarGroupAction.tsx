import { omit } from "solid-js";
import type { SidebarGroupActionProps } from "./SidebarGroupAction.types";
import { cn } from "~/utils";
import { dynamic, type ValidComponent } from "@solidjs/web";

export const SidebarGroupAction = <T extends ValidComponent = "button">(
  props: SidebarGroupActionProps<T>,
) => {
  const component = () =>
    (props as { component?: ValidComponent }).component ?? "button";

  const others = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "class",
    "children",
  );
  const Component = dynamic(component);

  return (
    <Component
      data-slot="sidebar-group-action"
      data-sidebar="group-action"
      type={component() === "button" ? "button" : undefined}
      class={[
        cn(
          "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </Component>
  );
};
