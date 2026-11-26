import { Show, omit, createMemo } from "solid-js";
import type { SidebarMenuSkeletonProps } from "./SidebarMenuSkeleton.types";
import { clsx, mergeDefaults } from "~/utils";
import { Skeleton } from "~/components/skeleton";

export const SidebarMenuSkeleton = (props: SidebarMenuSkeletonProps) => {
  const merged = mergeDefaults({ showIcon: false } as const, props);

  const others = createMemo(() => ({ ...omit(merged, "showIcon", "class") }));

  const width = () => `${Math.floor(Math.random() * 40) + 50}%`;

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      class={[
        clsx("flex h-8 items-center gap-2 rounded-md px-2", merged.class),
      ]}
      {...others()}
    >
      <Show when={merged.showIcon}>
        <Skeleton class="size-4 rounded-md" data-sidebar="menu-skeleton-icon" />
      </Show>

      <Skeleton
        class="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={{
          "--skeleton-width": width(),
        }}
      />
    </div>
  );
};
