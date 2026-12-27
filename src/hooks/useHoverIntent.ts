import { createEffect, onSettled, type Accessor } from "solid-js";

interface UseHoverIntentOptions<R extends string> {
  open: Accessor<boolean>;
  disabled: Accessor<boolean>;
  commit: (next: boolean, reason: R, event?: Event) => void;
  /** 默认打开延迟；requestOpen 可再传 delayOverride */
  openDelay: () => number;
  /** 默认关闭延迟；requestClose 可再传 delayOverride */
  closeDelay: () => number;
  /**
   * 定时器启动前的抢占钩子（TooltipGroup 用）。返回 true 表示已经自行
   * 处理（例如立即打开），本次不再排 openDelay。
   */
  onBeforeOpen?: (reason: R, event?: Event) => boolean;
}

/**
 * Tooltip / HoverCard 共用的 hover 延迟状态机：
 * openDelay / closeDelay 两个定时器、立即开关、keepOpen 与 owner teardown。
 */
export function useHoverIntent<R extends string>(
  options: UseHoverIntentOptions<R>,
) {
  let openTimer: number | undefined;
  let closeTimer: number | undefined;

  const clearTimers = () => {
    if (openTimer !== undefined) {
      window.clearTimeout(openTimer);
      openTimer = undefined;
    }
    if (closeTimer !== undefined) {
      window.clearTimeout(closeTimer);
      closeTimer = undefined;
    }
  };

  const requestOpen = (reason: R, event?: Event, delayOverride?: number) => {
    clearTimers();
    if (options.disabled() || options.open()) return;
    if (options.onBeforeOpen?.(reason, event)) return;
    openTimer = window.setTimeout(() => {
      openTimer = undefined;
      // 延迟期间可能被禁用或由外部打开，真正提交前重新核对一次。
      if (!options.disabled() && !options.open()) {
        options.commit(true, reason, event);
      }
    }, delayOverride ?? options.openDelay());
  };

  // disabled 变真时撤掉待执行的打开定时器，不必等它到期再丢弃。
  createEffect(
    () => options.disabled(),
    (disabled) => {
      if (!disabled || openTimer === undefined) return;
      window.clearTimeout(openTimer);
      openTimer = undefined;
    },
  );

  const requestClose = (reason: R, event?: Event, delayOverride?: number) => {
    clearTimers();
    closeTimer = window.setTimeout(
      () => options.commit(false, reason, event),
      delayOverride ?? options.closeDelay(),
    );
  };

  const openImmediate = (reason: R, event?: Event) => {
    if (options.disabled()) return;
    clearTimers();
    options.commit(true, reason, event);
  };

  const closeImmediate = (reason: R, event?: Event) => {
    clearTimers();
    options.commit(false, reason, event);
  };

  const keepOpen = () => {
    if (closeTimer === undefined) return;
    window.clearTimeout(closeTimer);
    closeTimer = undefined;
  };

  // 定时器随组件 owner 释放，避免卸载后仍回调 onOpenChange。
  onSettled(() => clearTimers);

  return {
    requestOpen,
    requestClose,
    openImmediate,
    closeImmediate,
    keepOpen,
    clearTimers,
  };
}
