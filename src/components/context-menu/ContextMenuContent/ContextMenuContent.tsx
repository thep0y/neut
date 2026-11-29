import { createEffect, createMemo, omit, Show } from "solid-js";
import { useContextMenuContext } from "../ContextMenu/ContextMenu.context";
import { ContextMenuPopupSurface } from "./ContextMenuPopupSurface";
import type { ContextMenuContentProps } from "./ContextMenuContent.types";
import { createContextMenuPopupRuntime } from "./useContextMenuContent";

/**
 * ContextMenu 的浮层内容:Portal + Positioner + Popup 三者的组合,
 * 对应 shadcn 的 `<ContextMenuContent>`。
 *
 * 锚点是根组件根据鼠标坐标生成的虚拟元素,所以定位方式是 position:fixed
 * (Portal 到 body 后不受祖先定位影响)。
 */
export function ContextMenuContent(props: ContextMenuContentProps) {
  const root = useContextMenuContext("ContextMenuContent");
  const rest = createMemo(() => ({
    ...omit(
      props,
      "class",
      "style",
      "children",
      "side",
      "align",
      "sideOffset",
      "alignOffset",
      "collisionPadding",
      "dir",
      "finalFocus",
      "onKeyDown",
    ),
  }));

  const side = () => props.side ?? "right";
  const align = () => props.align ?? "start";

  const runtime = createContextMenuPopupRuntime({
    root,
    open: root.open,
    isSubmenu: false,
    reference: root.anchor,
    side,
    align,
    sideOffset: () => props.sideOffset ?? 0,
    alignOffset: () => props.alignOffset ?? 4,
    collisionPadding: () => props.collisionPadding ?? 5,
    dir: () => props.dir,
  });

  // Popup 的 finalFocus 是浮层级配置,但焦点回收由根组件统一执行,
  // 因此这里把值同步给根状态。
  createEffect(
    () => props.finalFocus !== false,
    (finalFocus) => {
      root.setFinalFocus(finalFocus);
    },
  );

  return (
    <Show when={root.anchor() !== undefined}>
      <ContextMenuPopupSurface
        runtime={runtime}
        dataSlot="context-menu-content"
        contentId={root.contentId}
        labelledBy={root.triggerId}
        orientation={root.orientation}
        disabled={root.disabled}
        open={root.open}
        side={side}
        dir={() => props.dir}
        registerMenuElement={root.registerMenuElement}
        class={props.class}
        style={props.style}
        onKeyDown={props.onKeyDown}
        rest={rest()}
      >
        {props.children}
      </ContextMenuPopupSurface>
    </Show>
  );
}
