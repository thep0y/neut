import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  untrack,
} from "solid-js";
import { useEscapeLayer, useScrollLock } from "~/hooks";
import { ContextMenuContext } from "~/components/context-menu/ContextMenu/ContextMenu.context";
import type {
  ContextMenuChangeEventReason,
  ContextMenuContextValue,
} from "~/components/context-menu/context-menu.types";
import { createChangeEventDetails } from "~/components/context-menu/context-menu.utils";
import { DropdownMenuContext } from "./DropdownMenu.context";
import type { DropdownMenuProps } from "./DropdownMenu.types";
import type { JSX } from "@solidjs/web";

/** 菜单自身（根菜单/子菜单）的 popup 容器，允许在锁滚动期间继续在菜单内部滚动 */
const MENU_POPUP_SELECTOR =
  '[data-slot="dropdown-menu-content"],[data-slot="dropdown-menu-sub-content"]';

/**
 * DropdownMenu 根组件：不渲染 DOM，负责状态、触发锚点与外部交互，
 * 并复用 context-menu 的菜单运行时（定位/注册表/键盘/子菜单）。
 *
 * 与 ContextMenu 的区别：锚点是触发器元素（不是鼠标坐标），通过点击/键盘打开。
 */
export function DropdownMenu(props: DropdownMenuProps): JSX.Element {
  // 初始快照只取一次：body 顶层读取不会被追踪，用 untrack 明确表达意图。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  const open = createMemo(() =>
    props.open !== undefined ? props.open : internalOpen(),
  );
  const disabled = createMemo(() => !!props.disabled);
  const loopFocus = createMemo(() => props.loopFocus ?? true);
  const orientation = createMemo(() => props.orientation ?? "vertical");
  const highlightItemOnHover = createMemo(
    () => props.highlightItemOnHover ?? true,
  );
  const modal = createMemo(() => props.modal ?? true);

  useScrollLock(() => open() && modal(), {
    allowedSelector: MENU_POPUP_SELECTOR,
  });

  const [finalFocus, setFinalFocus] = createSignal(true);
  const [pendingHighlight, setPendingHighlight] = createSignal<
    "first" | "last"
  >();
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const contentId = `dropdown-menu-content-${createUniqueId()}`;
  const triggerId = `dropdown-menu-trigger-${createUniqueId()}`;

  const menuElements = new Set<HTMLElement>();

  const restoreFocus = () => {
    const el = trigger();
    if (el && typeof el.focus === "function") {
      el.focus({ preventScroll: true });
    }
  };

  const commit = (
    next: boolean,
    reason: ContextMenuChangeEventReason,
    event?: Event,
  ): boolean => {
    // 先回调再落状态：details.cancel() 可以否决本次变更。
    // 之前与 ContextMenu 不一致，DropdownMenu 的 cancel() 完全无效。
    const details = createChangeEventDetails(reason, event, trigger());
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return false;
    if (props.open === undefined) setInternalOpen(next);
    return true;
  };

  let previousOpen: boolean | undefined;
  let closedInternally = false;
  createEffect(
    () => ({ open: open(), finalFocus: finalFocus(), trigger: trigger() }),
    ({ open: isOpen, finalFocus: shouldFocus, trigger: triggerEl }) => {
      const wasOpen = previousOpen;
      previousOpen = isOpen;
      if (!wasOpen || isOpen) return;
      if (closedInternally) {
        closedInternally = false;
        return;
      }
      if (!shouldFocus) return;
      const active = document.activeElement;
      const insideClosingContent =
        active instanceof Element &&
        active.closest('[data-slot$="-content"]') !== null;
      // 外部点击时焦点已落在用户点中的目标上，不能抢；关闭中的菜单内容
      // 不算"用户目标"，它马上会被卸载，仍应把焦点还给触发器。
      if (active !== document.body && !insideClosingContent) return;
      const el = triggerEl?.isConnected ? triggerEl : undefined;
      el?.focus({ preventScroll: true });
    },
  );

  const closeAll = (reason: ContextMenuChangeEventReason, event?: Event) => {
    if (!open()) return;
    const wasOpen = open();
    if (!commit(false, reason, event)) return;
    closedInternally = true;
    // staged signal 下 open() 此时仍是旧值，不能拿它判断受控调用方是否采纳；
    // commit() 返回 false 已经覆盖 cancel() 的情况。
    if (wasOpen && reason !== "outside-press" && finalFocus()) restoreFocus();
  };

  const setOpen = (next: boolean, event?: Event) => {
    if (disabled() && next) return;
    if (next === open()) return;
    commit(next, next ? "trigger-press" : "imperative-action", event);
  };

  const openWithHighlight = (highlight: "first" | "last", event?: Event) => {
    if (disabled() || open()) return;
    setPendingHighlight(highlight);
    if (!commit(true, "trigger-press", event)) setPendingHighlight(undefined);
  };

  // 关闭后清掉待消费的高亮，避免下一次点击打开沿用上次的 ArrowUp。
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) setPendingHighlight(undefined);
    },
  );

  const toggle = (event?: Event) => {
    if (disabled()) return;
    if (open()) closeAll("trigger-press", event);
    else commit(true, "trigger-press", event);
  };

  const isInsideMenu = (node: Node | null): boolean => {
    if (!node || !(node instanceof Element)) return false;
    for (const el of menuElements) {
      if (el.contains(node)) return true;
    }
    return false;
  };

  const isInsideTrigger = (node: Node | null): boolean => {
    if (!node || !(node instanceof Element)) return false;
    return !!trigger()?.contains(node);
  };

  const registerMenuElement = (el: HTMLElement) => {
    menuElements.add(el);
    return () => {
      menuElements.delete(el);
    };
  };

  useEscapeLayer({
    enabled: open,
    onEscape: (event) => closeAll("escape-key", event),
  });

  // 打开期间：点击菜单与触发器之外关闭。
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return;

      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as Node | null;
        if (isInsideMenu(target) || isInsideTrigger(target)) return;
        closeAll("outside-press", e);
      };

      document.addEventListener("pointerdown", onPointerDown, true);
      return () =>
        document.removeEventListener("pointerdown", onPointerDown, true);
    },
  );

  // 复用 context-menu 运行时的 root 契约；dropdown 不使用坐标锚点。
  const rootCtx: ContextMenuContextValue = {
    open,
    disabled,
    loopFocus,
    orientation,
    highlightItemOnHover,
    trigger,
    setTrigger,
    anchor: () => undefined,
    contentId,
    triggerId,
    finalFocus,
    setFinalFocus,
    openAt: () => {},
    closeAll,
    registerMenuElement,
    isInsideMenu,
  };

  return (
    <ContextMenuContext value={rootCtx}>
      <DropdownMenuContext
        value={{
          open,
          disabled,
          setOpen,
          openWithHighlight,
          pendingHighlight,
          toggle,
          trigger,
          setTrigger,
          contentId,
          triggerId,
        }}
      >
        {props.children}
      </DropdownMenuContext>
    </ContextMenuContext>
  );
}
