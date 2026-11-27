import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  untrack,
} from "solid-js";
import { useEscapeLayer, useScrollLock } from "~/hooks";
import { DrawerContext } from "./Drawer.context";
import { createDrawerChangeEventDetails } from "./create-change-event-details";
import type { DrawerProps } from "./Drawer.types";
import type { JSX } from "@solidjs/web";

/**
 * Drawer 根组件：不渲染 DOM，负责开关状态、modal 锁滚动与外部交互，
 * 通过 context 驱动 Trigger/Content 等子部件。
 */
export function Drawer(props: DrawerProps): JSX.Element {
  // defaultOpen 只作为初始种子读取一次，后续由 open() 派生。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  const open = createMemo(() =>
    props.open !== undefined ? props.open : internalOpen(),
  );
  // 初始快照只取一次：body 顶层读取不会被追踪，用 untrack 明确表达意图。
  const [show, setShow] = createSignal(untrack(open));

  const modal = createMemo(() => props.modal ?? true);
  const swipeDirection = createMemo(() => props.swipeDirection ?? "down");
  const showSwipeHandle = createMemo(() => props.showSwipeHandle === true);
  const disablePointerDismissal = createMemo(
    () => props.disablePointerDismissal === true,
  );

  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const [popup, setPopup] = createSignal<HTMLElement>();
  const [titleId, setTitleId] = createSignal<string>();
  const [descriptionId, setDescriptionId] = createSignal<string>();
  const contentId = `drawer-content-${createUniqueId()}`;

  // 打开时立刻挂载；关闭时保留到退场动画结束（由 Content 的 transitionend 收尾）
  createEffect(
    () => open(),
    (isOpen) => {
      if (isOpen) setShow(true);
    },
  );

  const restoreFocus = () => {
    const el = trigger();
    if (el && typeof el.focus === "function") {
      el.focus({ preventScroll: true });
    }
  };

  const setOpen = (
    next: boolean,
    reason: Parameters<typeof createDrawerChangeEventDetails>[0],
    event?: Event,
  ) => {
    if (next === open() && next) return;
    const details = createDrawerChangeEventDetails(reason, event, trigger());
    // 先回调再落状态：调用方可以在 details.cancel() 里否决本次变更
    // （对齐 Base UI 的 ChangeEventDetails 语义，与 ToggleGroup / TimePicker 一致）
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (props.open === undefined) setInternalOpen(next);
  };

  // Modal 打开时锁定页面滚动，浮层内部仍可滚动
  useScrollLock(() => open() && modal(), {
    allowedSelector: '[data-slot="drawer-popup"]',
  });

  /**
   * Drawer 内部打开 Select/Popover/Menu 等 Portal 浮层时，pointerdown 的
   * DOM 祖先不在 drawer-popup 里；不识别这些层就会先关 Drawer，丢掉表单。
   */
  const NESTED_FLOATING_SELECTOR = [
    '[data-slot="select-content"]',
    '[data-slot="combobox-content"]',
    '[data-slot="dropdown-menu-content"]',
    '[data-slot="dropdown-menu-sub-content"]',
    '[data-slot="context-menu-content"]',
    '[data-slot="context-menu-sub-content"]',
    '[data-slot="popover-content"]',
    '[data-slot="hover-card-content"]',
    '[data-slot="tooltip-content"]',
    '[data-slot="dialog-content"]',
    '[data-slot="alert-dialog-content"]',
    '[data-slot="sheet-content"]',
  ].join(",");

  // 打开期间：Esc 关闭（共享层栈，只关最上层）
  useEscapeLayer({
    enabled: open,
    onEscape: (event) => setOpen(false, "escape-key", event),
  });

  // （非 disablePointerDismissal）点击外部关闭
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return;

      const onPointerDown = (e: PointerEvent) => {
        if (disablePointerDismissal()) return;
        const target = e.target as Node | null;
        if (popup()?.contains(target)) return;
        if (trigger()?.contains(target)) return;
        const targetElement =
          target instanceof Element ? target : target?.parentElement;
        if (targetElement?.closest(NESTED_FLOATING_SELECTOR)) return;
        setOpen(false, "outside-press", e);
      };

      document.addEventListener("pointerdown", onPointerDown, true);
      return () =>
        document.removeEventListener("pointerdown", onPointerDown, true);
    },
  );

  const ctx = {
    open,
    setOpen,
    show,
    setShow,
    modal,
    swipeDirection,
    showSwipeHandle,
    disablePointerDismissal,
    trigger,
    setTrigger,
    popup,
    setPopup,
    contentId,
    titleId,
    setTitleId,
    descriptionId,
    setDescriptionId,
    restoreFocus,
  };

  return <DrawerContext value={ctx}>{props.children}</DrawerContext>;
}
