import { createEffect, omit } from "solid-js";
import { cn } from "~/utils";
import { useContextMenuContext } from "~/components/context-menu/ContextMenu/ContextMenu.context";
import { useDropdownMenuContext } from "../DropdownMenu/DropdownMenu.context";
import { ContextMenuPopupSurface } from "~/components/context-menu/ContextMenuContent/ContextMenuPopupSurface";
import { createContextMenuPopupRuntime } from "~/components/context-menu/ContextMenuContent/useContextMenuContent";
import { useDropdownMenuPortal } from "../DropdownMenuPortal/DropdownMenuPortal.context";
import type { DropdownMenuContentProps } from "./DropdownMenuContent.types";

/**
 * 菜单内容：复用 context-menu 的浮层运行时与展示骨架，
 * 仅把定位锚点换成触发器、data-slot 换成 dropdown-menu-content。
 */
export function DropdownMenuContent(props: DropdownMenuContentProps) {
  const root = useContextMenuContext("DropdownMenuContent");
  const dropdown = useDropdownMenuContext("DropdownMenuContent");
  const container = useDropdownMenuPortal();
  const rest = omit(
    props,
    "side",
    "align",
    "sideOffset",
    "alignOffset",
    "collisionPadding",
    "class",
    "style",
    "onKeyDown",
    "finalFocus",
    "children",
    "id",
  );

  const side = () => props.side ?? "bottom";
  const align = () => props.align ?? "start";

  createEffect(
    () => props.finalFocus !== false,
    (finalFocus) => {
      root.setFinalFocus(finalFocus);
    },
  );

  const runtime = createContextMenuPopupRuntime({
    root,
    open: root.open,
    isSubmenu: false,
    reference: root.trigger,
    initialHighlight: () => dropdown.pendingHighlight(),
    side,
    align,
    sideOffset: () => props.sideOffset ?? 4,
    alignOffset: () => props.alignOffset ?? 0,
    collisionPadding: () => props.collisionPadding ?? 8,
    dir: () => props.dir,
  });

  return (
    <ContextMenuPopupSurface
      runtime={runtime}
      container={container}
      positionerSlot="dropdown-menu-positioner"
      dataSlot="dropdown-menu-content"
      consumeHide
      contentId={root.contentId}
      labelledBy={root.trigger()?.id ?? root.triggerId}
      orientation={root.orientation}
      disabled={root.disabled}
      open={root.open}
      side={side}
      dir={() => props.dir}
      registerMenuElement={root.registerMenuElement}
      class={cn("min-w-32", props.class)}
      style={props.style}
      onKeyDown={props.onKeyDown}
      rest={rest as Record<string, unknown>}
    >
      {props.children}
    </ContextMenuPopupSurface>
  );
}
