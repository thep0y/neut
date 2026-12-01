import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  untrack,
} from "solid-js";
import { EXIT_FALLBACK_MS, useEscapeLayer, useScrollLock } from "~/hooks";
import { createChangeEventDetails } from "~/utils";
import { DrawerContext } from "./Drawer.context";
import type { DrawerChangeReason, DrawerProps } from "./Drawer.types";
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
  const show = createMemo<boolean>((previous) => {
    if (open()) return true;
    return !!previous && !animationDone();
  });
  /** 退场动画结束：memo 据此卸载 */
  const setShow = (next: boolean) => setAnimationDone(!next);
  /**
   * 退出动画是否已经结束。show 用 memo 派生（见下方），避免 effect 回写信号
   * 造成 EFFECT_RELAY_TEAR。
   */
  const [animationDone, setAnimationDone] = createSignal(!untrack(open));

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

  // 每次打开都复位"退场已结束"标记，下一次关闭才能保留内容播放退场动画。
  createEffect(
    () => open(),
    (isOpen) => {
      if (isOpen) setAnimationDone(false);
    },
  );

  // 退场兜底：自定义样式覆盖 transition、motion-reduce 或忘写 transition 时，
  // transitionend 不会触发；没有兜底会让 show 永久为 true（滚动锁定也永不释放）。
  createEffect(
    () => ({ open: open(), show: show() }),
    (state) => {
      if (state.open || !state.show) return;
      const timer = window.setTimeout(() => setShow(false), EXIT_FALLBACK_MS);
      return () => window.clearTimeout(timer);
    },
  );

  // 受控打开/外部置 false 时没有 trigger 可还；记录打开前的焦点作为兜底。
  // SSR 下组件体没有 document：这里只声明，赋值放到 effect apply（仅客户端）。
  let previouslyFocused: HTMLElement | undefined;
  const restoreFocus = () => {
    const triggerEl = trigger();
    const el = triggerEl?.isConnected
      ? triggerEl
      : previouslyFocused?.isConnected
        ? previouslyFocused
        : undefined;
    el?.focus({ preventScroll: true });
  };

  let previousOpen: boolean | undefined;
  createEffect(
    () => ({ open: open(), trigger: trigger() }),
    ({ open: isOpen, trigger: triggerEl }) => {
      const wasOpen = previousOpen;
      previousOpen = isOpen;
      if (isOpen) {
        // activeElement 在浏览器里是 Element（通常是 HTMLElement/body）；
        // 这里只用于关闭时把焦点还回去，按 HTMLElement 处理即可。
        previouslyFocused = document.activeElement as HTMLElement;
        return;
      }
      if (wasOpen !== true) return;
      // 外部点击时焦点已经落在用户点击的目标上，不能抢回来；
      // 只有焦点掉到 body（受控关闭/程序化关闭）才执行兜底。
      if (document.activeElement !== document.body) return;
      const el = triggerEl?.isConnected
        ? triggerEl
        : previouslyFocused?.isConnected
          ? previouslyFocused
          : undefined;
      el?.focus({ preventScroll: true });
    },
  );

  const setOpen = (
    next: boolean,
    reason: DrawerChangeReason,
    event?: Event,
  ) => {
    if (next === open() && next) return;
    const details = createChangeEventDetails(reason, event, trigger());
    // 先回调再落状态：调用方可以在 details.cancel() 里否决本次变更
    // （对齐 Base UI 的 ChangeEventDetails 语义，与 ToggleGroup / TimePicker 一致）
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (props.open === undefined) setInternalOpen(next);
  };

  // Modal 打开时锁定页面滚动，浮层内部仍可滚动。
  // 用 `show` 而不是 `open`：退场动画期间保持锁滚动，否则正文滚动条会在
  // 面板还在滑出时出现，页面位移看起来像"闪一下"。
  useScrollLock(() => show() && modal(), {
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
