import { omit } from "solid-js";
import { Separator, type SeparatorProps } from "~/components/separator";
import { cn } from "~/utils";
import type { ContextMenuSeparatorProps } from "./ContextMenuSeparator.types";

/**
 * 菜单项之间的分隔线,复用项目已有的 `Separator`(与 SelectSeparator /
 * SidebarSeparator / ButtonGroupSeparator 是同一套写法)。
 *
 * 这里额外补上 `role="separator"` 与 `aria-orientation`:Base UI 的
 * `ContextMenu.Separator` 会暴露这个角色,而通用 Separator 组件本身不设置。
 */
export function ContextMenuSeparator(props: ContextMenuSeparatorProps) {
  const orientation = () => props.orientation ?? "horizontal";
  const rest = omit(props, "class", "orientation");

  return (
    <Separator
      {...(rest as SeparatorProps)}
      data-slot="context-menu-separator"
      orientation={orientation()}
      role="separator"
      class={cn("-mx-1 my-1", props.class)}
    />
  );
}
