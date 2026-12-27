import { Show, omit, merge } from "solid-js";
import type { SidebarProps } from "./Sidebar.types";
import { cn } from "~/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/sheet";
import { useSidebar } from "../SidebarProvider";

export const Sidebar = (props: SidebarProps) => {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar();

  const merged = merge(
    { side: "left", variant: "sidebar", collapsible: "offcanvas" } as const,
    props,
  );

  const others = omit(
    merged,
    "side",
    "variant",
    "collapsible",
    "class",
    "role",
    "children",
  );

  return (
    <Show
      when={merged.collapsible !== "none"}
      fallback={
        <div
          data-slot="sidebar"
          class={[
            cn(
              "flex h-full w-(--sidebar-width) flex-col",
              "bg-sidebar text-sidebar-foreground",
              merged.class,
            ),
          ]}
          {...others}
        >
          {merged.children}
        </div>
      }
    >
      <Show
        when={!isMobile()}
        fallback={
          <Sheet open={openMobile()} onOpenChange={setOpenMobile}>
            <SheetContent
              {...others}
              data-sidebar="sidebar"
              data-mobile="true"
              side={merged.side}
              showCloseButton={false}
              class={[
                "w-[min(18rem,85vw)] bg-sidebar p-0 text-sidebar-foreground",
                merged.class,
              ]}
            >
              <SheetHeader class="sr-only">
                <SheetTitle>Sidebar</SheetTitle>
                <SheetDescription>
                  Displays the mobile sidebar.
                </SheetDescription>
              </SheetHeader>
              <div class="flex h-full w-full flex-col">{merged.children}</div>
            </SheetContent>
          </Sheet>
        }
      >
        <div
          class="group peer hidden text-sidebar-foreground md:block"
          data-state={state()}
          data-collapsible={state() === "collapsed" ? merged.collapsible : ""}
          data-variant={merged.variant}
          data-side={merged.side}
          data-slot="sidebar"
        >
          {/* This is what handles the sidebar gap on desktop */}
          <div
            data-slot="sidebar-gap"
            class={cn(
              "relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear",
              "group-data-[collapsible=offcanvas]:w-0",
              "group-data-[side=right]:rotate-180",
              merged.variant === "floating" || merged.variant === "inset"
                ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
                : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)",
            )}
          />
          <div
            data-slot="sidebar-container"
            data-side={merged.side}
            role={merged.role}
            class={[
              cn(
                "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:-left-(--sidebar-width) data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:-right-(--sidebar-width) md:flex",
                // Adjust the padding for floating and inset variants.
                merged.variant === "floating" || merged.variant === "inset"
                  ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
                  : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l",
                merged.class,
              ),
            ]}
            {...others}
          >
            <div
              data-sidebar="sidebar"
              data-slot="sidebar-inner"
              class="flex size-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1 group-data-[variant=floating]:ring-sidebar-border"
            >
              {merged.children}
            </div>
          </div>
        </div>
      </Show>
    </Show>
  );
};
