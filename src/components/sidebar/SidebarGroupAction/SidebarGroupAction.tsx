import { omit, createMemo, merge } from "solid-js";
import type { SidebarGroupActionProps } from "./SidebarGroupAction.types";
import { clsx } from "~/utils";
import { dynamic, type ValidComponent } from "@solidjs/web";

export const SidebarGroupAction = <T extends ValidComponent = "button">(
  props: SidebarGroupActionProps<T>,
) => {
  const merged = merge({ component: "button" } as const, props);

  const others = createMemo(() => ({ ...omit(merged, "component", "class") }));
  const Component = dynamic(() => merged.component as ValidComponent);

  return (
    <Component
      data-slot="sidebar-group-action"
      data-sidebar="group-action"
      class={[
        clsx(
          "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
          merged.class,
        ),
      ]}
      {...others()}
    />
  );
};
