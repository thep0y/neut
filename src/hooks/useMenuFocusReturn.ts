import { createEffect, type Accessor } from "solid-js";

interface UseMenuFocusReturnOptions {
  open: Accessor<boolean>;
  finalFocus: Accessor<boolean>;
  trigger: Accessor<HTMLElement | undefined>;
  /** 焦点是否仍在本次菜单的浮层内容内（不能按通用 data-slot 后缀猜测）。 */
  isInsideContent: (active: Element) => boolean;
}

/**
 * 菜单关闭后的焦点归还：
 * - closeAll 主动关闭时由调用方 restoreFocus（outside-press 除外）；
 * - 受控 open 被外部置 false 时 effect 兜底：若焦点已掉到 body（或仍在
 *   即将卸载的菜单内容里），把焦点还给触发器。
 *
 * ContextMenu / DropdownMenu 共用这一份边沿检测与 closedInternally 双通道。
 */
export function useMenuFocusReturn(options: UseMenuFocusReturnOptions) {
  let previousOpen: boolean | undefined;
  let closedInternally = false;

  const restoreFocus = () => {
    const el = options.trigger();
    if (el && typeof el.focus === "function") {
      el.focus({ preventScroll: true });
    }
  };

  createEffect(
    () => ({
      open: options.open(),
      finalFocus: options.finalFocus(),
      trigger: options.trigger(),
    }),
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
        active instanceof Element && options.isInsideContent(active);
      // 外部点击时焦点已落在用户点中的目标上，不能抢；关闭中的菜单内容
      // 不算"用户目标"，它马上会被卸载，仍应把焦点还给触发器。
      if (active !== document.body && !insideClosingContent) return;
      const el = triggerEl?.isConnected ? triggerEl : undefined;
      el?.focus({ preventScroll: true });
    },
  );

  return {
    restoreFocus,
    markClosedInternally: () => {
      closedInternally = true;
    },
  };
}
