import { type Accessor, createEffect } from "solid-js";
import { acquireModalInert } from "./modal-inert";

/** 只在浮层内部参与 Tab 循环的可聚焦元素。 */
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "summary",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/** 浏览器里判断真实可见；jsdom 没有 checkVisibility，保留原有 DOM 断言。 */
function isVisible(element: HTMLElement): boolean {
  if (element.hidden) return false;
  if (element.closest('[aria-hidden="true"],[inert]')) return false;
  if (typeof element.checkVisibility === "function") {
    return (
      element.checkVisibility({
        checkOpacity: true,
        checkVisibilityCSS: true,
      }) && element.getClientRects().length > 0
    );
  }
  return element.getAttribute("aria-hidden") !== "true";
}

/**
 * 模态 Dialog 的焦点边界：打开时记住焦点来源，关闭时还回去；
 * Tab / Shift+Tab 在浮层内首尾循环。
 *
 * 没有用 focusin 强制拉回焦点，是因为 Dialog 内可能嵌套 Select/Popover 等
 * Portal 浮层；它们在 DOM 上不在 surface 内，强行拉回会中断嵌套浮层。
 * 键盘 Tab 循环覆盖了主要的"焦点逃出模态框"路径。
 */
export interface UseFocusTrapOptions {
  /** 关闭时是否把焦点还原到打开前元素；Drawer 自己管理退场后再还原，传 false */
  restoreFocus?: boolean;
  /**
   * 打开时是否把浮层之外的宿主节点设为 inert（模态 Dialog 用）。
   *
   * 顺序要求：先记录打开前的焦点，再 inert 背景；cleanup 时先解除背景 inert，
   * 再还原焦点。否则真实浏览器里背景节点处于 inert，restoreFocus() 的 focus()
   * 会被忽略（jsdom 不拦截 inert，所以这个顺序必须由实现与测试共同保证）。
   */
  inertBackground?: boolean;
}

/**
 * 浮层焦点边界：Tab / Shift+Tab 在容器内首尾循环；可选关闭时还原焦点。
 * Dialog 用完整行为，Drawer 只借 Tab 循环（还原时机由退场动画决定）。
 */
export function useFocusTrap(
  open: Accessor<boolean>,
  options: UseFocusTrapOptions = {},
) {
  // Solid 2 的 SSR：hook 体在组件创建阶段执行，服务端没有 document。
  // 这里只保存“打开前的焦点”，赋值推迟到 effect apply（仅客户端运行）。
  let previousFocus: HTMLElement | undefined;

  const focus = (element: HTMLElement) => {
    element.focus({ preventScroll: true });
  };

  const focusable = (surface: HTMLElement): HTMLElement[] =>
    [...surface.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
      // 原生 button/a 等即使带 tabindex="-1" 也会被选择器命中，但它们不在
      // 浏览器的 Tab 顺序里，必须排除，否则 Tab 循环会聚焦到不可 Tab 的控件。
      (element) => element.tabIndex >= 0 && isVisible(element),
    );

  const restoreFocus = () => {
    const target = previousFocus;
    previousFocus = undefined;
    if (target?.isConnected) {
      focus(target);
    }
  };

  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return;
      // 打开前的焦点可能落在 body（例如通过受控 open 直接打开）；
      // 关闭时不要主动把焦点抢回 body。
      const active = document.activeElement;
      previousFocus =
        active !== null && active !== document.body
          ? (active as HTMLElement)
          : undefined;
      // 先记录 previousFocus 再 acquire inert：背景一旦 inert，后续读取的
      // activeElement 可能已经被浏览器移走，且还焦也会被 inert 阻止。
      const releaseInert = options.inertBackground
        ? acquireModalInert()
        : undefined;
      // 是否还焦在打开时确定，保持与旧实现一致（cleanup 阶段不再读取选项）。
      const shouldRestoreFocus = options.restoreFocus !== false;
      return () => {
        // 先释放背景 inert 再还原焦点，否则真实浏览器会拒绝聚焦 inert 内的元素。
        releaseInert?.();
        if (shouldRestoreFocus) restoreFocus();
      };
    },
  );

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Tab") return;

    const surface = event.currentTarget as HTMLElement;
    const items = focusable(surface);
    if (items.length === 0) {
      event.preventDefault();
      focus(surface);
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const outside = !surface.contains(active);

    if (event.shiftKey) {
      if (active === surface || active === first || outside) {
        event.preventDefault();
        focus(last);
      }
      return;
    }

    if (active === surface || active === last || outside) {
      event.preventDefault();
      focus(first);
    }
  };

  return { handleKeyDown };
}
