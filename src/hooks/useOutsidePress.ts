import { createEffect, type Accessor } from "solid-js";

interface UseOutsidePressOptions {
  /** 只在浮层打开期间监听 */
  enabled: Accessor<boolean>;
  /** 返回 true 表示事件发生在浮层之外，需要关闭 */
  isOutside: (event: Event) => boolean;
  /** 关闭动作；事件原样传入，便于构造 ChangeEventDetails */
  onOutside: (event: Event) => void;
  /** 默认 pointerdown */
  eventName?: "pointerdown" | "contextmenu" | "mousedown";
  /** 默认捕获阶段，先于页面上的普通点击处理 */
  capture?: boolean;
}

/**
 * 浮层外部点击关闭的统一入口。
 *
 * 只负责“开关监听 + 外层判断”，不碰 stopPropagation：外部点击必须继续
 * 到达真实目标。各组件的差异（是否包含 trigger、右键是否交给 contextmenu）
 * 通过 isOutside 回调表达。
 */
export function useOutsidePress(options: UseOutsidePressOptions): void {
  createEffect(options.enabled, (enabled) => {
    if (!enabled) return;

    const eventName = options.eventName ?? "pointerdown";
    const capture = options.capture ?? true;
    const listener = (event: Event) => {
      if (options.isOutside(event)) options.onOutside(event);
    };

    document.addEventListener(eventName, listener, { capture });
    return () => document.removeEventListener(eventName, listener, { capture });
  });
}
