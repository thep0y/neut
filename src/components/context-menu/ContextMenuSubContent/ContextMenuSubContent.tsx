import { createEffect, omit, untrack } from "solid-js";
import { cn } from "~/utils";
import { ContextMenuPopupSurface } from "../ContextMenuContent/ContextMenuPopupSurface";
import { createContextMenuPopupRuntime } from "../ContextMenuContent/useContextMenuContent";
import { useContextMenuSubmenu } from "../context-menu.context";
import { cancelSubmenuCloseChain } from "../context-menu.utils";
import type { ContextMenuSubContentProps } from "./ContextMenuSubContent.types";

/**
 * 子菜单的浮层内容。定位锚点是子菜单触发器,而不是鼠标坐标;
 * 其余(键盘导航、高亮、关闭行为)与根菜单共用同一套运行时。
 */
export function ContextMenuSubContent(props: ContextMenuSubContentProps) {
  const submenu = useContextMenuSubmenu("ContextMenuSubContent");
  const rest = omit(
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
    "onPointerEnter",
    "onPointerLeave",
  );

  const side = () => props.side ?? "inline-end";
  const align = () => props.align ?? "start";

  const runtime = createContextMenuPopupRuntime({
    root: submenu.root,
    open: submenu.open,
    parent: submenu.parentPopup,
    isSubmenu: true,
    reference: submenu.trigger,
    submenu,
    loopFocus: submenu.loopFocus,
    orientation: submenu.orientation,
    highlightItemOnHover: submenu.highlightItemOnHover,
    side,
    align,
    sideOffset: () => props.sideOffset ?? 0,
    alignOffset: () => props.alignOffset ?? 4,
    collisionPadding: () => props.collisionPadding ?? 5,
    dir: () => props.dir,
  });

  // 子菜单关闭后把焦点还给父浮层,并重新高亮触发器。
  // (通过鼠标移出/高亮切换关闭时不会走 closeSubmenu 的 focusTrigger 分支)
  // compute 收集边沿判断所需的全部响应式输入；apply 只在 open 的 true→false
  // 边沿做焦点回收。动作内部的 setActiveId 会读父浮层状态，显式 untrack。
  let previousOpen: boolean | undefined;
  createEffect(
    () => ({
      open: submenu.open(),
      rootOpen: submenu.root.open(),
      id: submenu.itemId(),
      // 兄弟子菜单已经接手时不要抢回高亮：setActiveId 会触发“切项即关子菜单”，
      // 把刚打开的新子菜单又关掉。
      parentOpenId: submenu.parentPopup.openPopupState?.()?.id,
    }),
    ({ open, rootOpen, id, parentOpenId }) => {
      const previous = previousOpen;
      previousOpen = open;
      if (previous === undefined || previous === open || open) return;
      if (!rootOpen || !id) return;
      if (parentOpenId && parentOpenId !== id) return;
      untrack(() => {
        // 高亮已经移到父级其他项时，不要把高亮抢回旧触发器；
        // 但仍需把焦点收回父浮层（如鼠标从子浮层移到普通项）。
        const currentActiveId = submenu.parentPopup.activeId();
        if (currentActiveId === undefined || currentActiveId === id) {
          submenu.parentPopup.setActiveId(id);
        }
        submenu.parentPopup.popup()?.focus({ preventScroll: true });
      });
    },
  );

  return (
    <ContextMenuPopupSurface
      runtime={runtime}
      dataSlot="context-menu-sub-content"
      contentId={runtime.popupCtx.menuId}
      labelledBy={submenu.itemId() ?? submenu.root.triggerId}
      orientation={submenu.orientation}
      disabled={submenu.root.disabled}
      open={submenu.open}
      side={side}
      dir={() => props.dir}
      registerMenuElement={submenu.root.registerMenuElement}
      class={cn("shadow-lg", props.class)}
      style={props.style}
      onKeyDown={props.onKeyDown}
      onPointerEnter={() => {
        cancelSubmenuCloseChain(submenu);
        props.onPointerEnter?.();
      }}
      onPointerLeave={() => {
        submenu.scheduleClose();
        props.onPointerLeave?.();
      }}
      rest={rest}
    >
      {props.children}
    </ContextMenuPopupSurface>
  );
}
