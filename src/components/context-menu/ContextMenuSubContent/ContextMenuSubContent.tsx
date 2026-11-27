import { createTrackedEffect, createMemo, omit } from "solid-js";
import { clsx } from "~/utils";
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
      "onPointerEnter",
      "onPointerLeave",
    ),
  }));

  const side = () => props.side ?? "right";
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
  // 保留单阶段 tracked 回调：只在 open 的 true→false 边沿执行，且动作内部的
  // setActiveId 会读父浮层 openPopupState，拆到 apply 阶段会触发严格读取告警。
  let previousOpen: boolean | undefined;
  createTrackedEffect(() => {
    const isOpen = submenu.open();
    const previous = previousOpen;
    previousOpen = isOpen;
    if (previous === undefined || previous === isOpen || isOpen) return;
    if (!submenu.root.open()) return;
    const id = submenu.itemId();
    if (!id) return;
    // 兄弟子菜单已经接手时不要抢回高亮：setActiveId 会触发“切项即关子菜单”，
    // 把刚打开的新子菜单又关掉。
    const openId = submenu.parentPopup.openPopupState?.()?.id;
    if (openId && openId !== id) return;
    submenu.parentPopup.setActiveId(id);
    submenu.parentPopup.popup()?.focus({ preventScroll: true });
  });

  return (
    <ContextMenuPopupSurface
      runtime={runtime}
      dataSlot="context-menu-sub-content"
      contentId={runtime.popupCtx.menuId}
      open={submenu.open}
      side={side}
      dir={() => props.dir}
      registerMenuElement={submenu.root.registerMenuElement}
      class={clsx("shadow-lg", props.class)}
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
      rest={rest()}
    >
      {props.children}
    </ContextMenuPopupSurface>
  );
}
