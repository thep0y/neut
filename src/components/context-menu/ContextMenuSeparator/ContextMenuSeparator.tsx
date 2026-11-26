import { omit } from "solid-js";
import { Separator, type SeparatorProps } from "~/components/separator";
import { clsx, mergeDefaults } from "~/utils";
import type { ContextMenuSeparatorProps } from "./ContextMenuSeparator.types";

/**
 * 菜单项之间的分隔线,复用项目已有的 `Separator`(与 SelectSeparator /
 * SidebarSeparator / ButtonGroupSeparator 是同一套写法)。
 *
 * 这里额外补上 `role="separator"` 与 `aria-orientation`:Base UI 的
 * `ContextMenu.Separator` 会暴露这个角色,而通用 Separator 组件本身不设置。
 */
export function ContextMenuSeparator(props: ContextMenuSeparatorProps) {
  const merged = mergeDefaults({ orientation: "horizontal" } as const, props);
  const rest = omit(merged, "class", "orientation");

  return (
    <Separator
      {...(rest as SeparatorProps)}
      data-slot="context-menu-separator"
      orientation={merged.orientation}
      role="separator"
      aria-orientation={merged.orientation}
      class={clsx("-mx-1 my-1", merged.class)}
    />
  );
}
