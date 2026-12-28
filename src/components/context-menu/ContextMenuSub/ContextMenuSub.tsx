import {
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  untrack,
} from "solid-js";
import { useContextMenuContext } from "../ContextMenu/ContextMenu.context";
import {
  ContextMenuSubmenuContext,
  useContextMenuPopup,
} from "../context-menu.context";
import type {
  ContextMenuChangeEventReason,
  ContextMenuSubmenuContextValue,
} from "../context-menu.types";
import { createChangeEventDetails } from "../context-menu.utils";
import type { ContextMenuSubProps } from "./ContextMenuSub.types";
import type { JSX } from "@solidjs/web";

/** 鼠标穿越触发器与子菜单之间的间隙时的防抖下限(毫秒) */
const HOVER_CLOSE_GRACE = 100;

/**
 * 子菜单根组件:不渲染 DOM,维护子菜单的开关状态、定位锚点(触发器)与
 * 与父浮层之间的联动(同一时间只允许一个子菜单打开)。
 */
export function ContextMenuSub(props: ContextMenuSubProps): JSX.Element {
  const root = useContextMenuContext("ContextMenuSub");
  const parentPopup = useContextMenuPopup("ContextMenuSub");

  // 默认开关只读一次作为初始值：untrack 声明一次性快照，
  // 父级后续改 defaultOpen 不覆盖本地开关状态（setter 覆盖本地状态）。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  const open = createMemo(() =>
    props.open !== undefined ? props.open : internalOpen(),
  );
  const disabled = createMemo(() => !!props.disabled);
  const closeParentOnEsc = createMemo(() => !!props.closeParentOnEsc);
  const loopFocus = createMemo(() => props.loopFocus ?? root.loopFocus());
  const orientation = createMemo(() => props.orientation ?? root.orientation());
  const highlightItemOnHover = createMemo(
    () => props.highlightItemOnHover ?? root.highlightItemOnHover(),
  );

  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const [itemId, setItemId] = createSignal<string>();

  let closeTimer: number | undefined;
  const cancelClose = () => {
    if (closeTimer !== undefined) {
      window.clearTimeout(closeTimer);
      closeTimer = undefined;
    }
  };
  // 关闭定时器属于组件生命周期，onSettled 的返回值在 owner 释放时执行。
  onSettled(() => cancelClose);

  const setOpen = (
    next: boolean,
    reason: ContextMenuChangeEventReason,
    event?: Event,
  ): boolean => {
    const details = createChangeEventDetails(reason, event, trigger());
    // 同根组件：先回调，cancel() 时不落状态
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return false;
    if (props.open === undefined) setInternalOpen(next);

    return true;
  };

  const closeSubmenu = (
    reason: ContextMenuChangeEventReason,
    event?: Event,
    focusTrigger = false,
  ) => {
    const id = itemId();
    cancelClose();
    // 先关自己再清父浮层登记。Solid 2 的 signal 写入是 staged 的，这些写入
    // 在本轮 flush 统一提交；顺序保留是为了让 onOpenChange 的 reason 与父层
    // openPopupState 的最终值配对，避免父层"切项即关子菜单"按旧登记关错。
    if (open() && !setOpen(false, reason, event)) return;
    if (id && parentPopup.openPopupState()?.id === id) {
      parentPopup.closeOpenPopup();
    }

    if (focusTrigger && id) {
      // 焦点还给父浮层,并重新高亮触发器,键盘可以继续在父菜单里导航
      parentPopup.setActiveId(id);
      parentPopup.popup()?.focus({ preventScroll: true });
    }
  };

  const openSubmenu = (reason: ContextMenuChangeEventReason, event?: Event) => {
    if (!root.open() || disabled()) return;
    const id = itemId();
    if (!id) return;
    cancelClose();
    if (open()) return;
    // 先登记到父浮层，父浮层据此保证"同时只有一个子菜单打开"。
    // 高亮与 openPopup 的写入都在本轮 flush 提交，顺序用于确定父层 flush 后
    // 读到的最终 openPopupState，避免高亮的"切项即关子菜单"清掉新登记。
    parentPopup.highlight?.(id);
    parentPopup.openPopup(id, reason, event);
    setOpen(true, reason, event);
  };

  // 受控 open / defaultOpen 不经过 openSubmenu，也要登记到父浮层，
  // 否则兄弟子菜单互斥逻辑看不到它，会出现两个子菜单同时展开。
  createEffect(
    () => ({ open: open(), id: itemId() }),
    ({ open: isOpen, id }) => {
      if (!isOpen || !id) return;
      // 只在子菜单自己打开时登记一次；父浮层已经有打开的 popup 时不要抢。
      // 父状态读取用 untrack，避免父层变化反过来驱动本 effect（互写回环）。
      if (untrack(() => parentPopup.openPopupState()?.id) !== undefined) return;
      parentPopup.openPopup(id, "imperative-action");
    },
  );

  const scheduleClose = (delay = HOVER_CLOSE_GRACE) => {
    cancelClose();
    closeTimer = window.setTimeout(
      () => {
        closeTimer = undefined;
        closeSubmenu("trigger-hover");
      },
      Math.max(delay, HOVER_CLOSE_GRACE),
    );
  };

  const ctx: ContextMenuSubmenuContextValue = {
    root,
    parentPopup,
    open,
    setOpen,
    disabled,
    closeParentOnEsc,
    loopFocus,
    orientation,
    highlightItemOnHover,
    trigger,
    setTrigger,
    itemId,
    setItemId,
    openSubmenu,
    closeSubmenu,
    scheduleClose,
    cancelClose,
  };

  return (
    <ContextMenuSubmenuContext value={ctx}>
      {props.children}
    </ContextMenuSubmenuContext>
  );
}
