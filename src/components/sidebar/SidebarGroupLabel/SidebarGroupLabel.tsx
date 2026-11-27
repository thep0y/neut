import { omit, createMemo, merge } from "solid-js";
import type { SidebarGroupLabelProps } from "./SidebarGroupLabel.types";
import { clsx } from "~/utils";
import { dynamic, type ValidComponent } from "@solidjs/web";

export const SidebarGroupLabel = <T extends ValidComponent = "div">(
  props: SidebarGroupLabelProps<T>,
) => {
  const merged = merge({ component: "div" } as const, props);

  const others = createMemo(() => ({ ...omit(merged, "component", "class") }));
  const Component = dynamic(() => merged.component as ValidComponent);

  return (
    <Component
      data-slot="sidebar-group-label"
      data-sidebar="group-label"
      class={[
        clsx(
          "flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
          merged.class,
        ),
      ]}
      {...others()}
    />
  );
};
