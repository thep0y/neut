import { createSignal, onSettled } from "solid-js";
import type { SwipeDirection } from "./Toast.types";
import type { JSX } from "@solidjs/web";

interface UseToastSwipeOptions {
  /** 是否允许滑动（dismissible、方向非空、非 loading 等由调用方决定） */
  enabled: () => boolean;
  /** 允许关闭的方向；空数组表示禁用 */
  directions: () => SwipeDirection[];
  /** 越过阈值后请求关闭 */
  onDismiss: () => void;
}

interface ToastSwipe {
  offset: () => { x: number; y: number } | undefined;
  style: () => JSX.CSSProperties;
  onPointerDown: (event: PointerEvent) => void;
  onPointerMove: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
  onPointerCancel: (event: PointerEvent) => void;
}

/** 超过该位移才认定为滑动手势，避免和点击/文本选择打架 */
const DRAG_THRESHOLD_PX = 8;
/** 越过该位移松手即关闭 */
const DISMISS_THRESHOLD_PX = 45;

function dominantDirection(dx: number, dy: number): SwipeDirection {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "bottom" : "top";
}

/**
 * 滑动关闭：指针按下后按主轴方向拖动 toast，松手时越过阈值则关闭。
 *
 * - 方向由 `directions` 白名单约束（默认按位置推导），不匹配时不动；
 * - 用 window 上的 move/up 监听而不是 pointer capture：jsdom 没有 capture API，
 *   而且指针移出元素后仍要继续跟手；
 * - 拖动期间写 `data-swiping` 供样式关掉过渡与堆叠 transform。
 */
export function useToastSwipe(options: UseToastSwipeOptions): ToastSwipe {
  const [offset, setOffset] = createSignal<{ x: number; y: number }>();
  let session:
    | { pointerId: number; startX: number; startY: number; dragging: boolean }
    | undefined;

  const cleanup = () => {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerCancel);
  };

  // 归属组件 owner：toast 提前退场/Toaster 被卸载时，window 级指针监听必须解绑，
  // 否则卸载后松手仍会回调 onDismiss 并继续写全局 store。
  onSettled(() => () => {
    cleanup();
    session = undefined;
  });

  const reset = () => {
    cleanup();
    session = undefined;
    setOffset(undefined);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!options.enabled() || event.button !== 0) return;
    session = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
  };

  function onPointerMove(event: PointerEvent) {
    if (!session || event.pointerId !== session.pointerId) return;
    const dx = event.clientX - session.startX;
    const dy = event.clientY - session.startY;

    if (!session.dragging) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      // 方向不在白名单内：整次手势作废，避免误拖
      if (!options.directions().includes(dominantDirection(dx, dy))) {
        reset();
        return;
      }
      session.dragging = true;
    }

    setOffset({ x: dx, y: dy });
  }

  function onPointerUp(event: PointerEvent) {
    if (!session || event.pointerId !== session.pointerId) return;
    const dx = event.clientX - session.startX;
    const dy = event.clientY - session.startY;
    const dragging = session.dragging;
    reset();

    if (!dragging) return;
    const direction = dominantDirection(dx, dy);
    const distance = Math.max(Math.abs(dx), Math.abs(dy));
    if (
      distance >= DISMISS_THRESHOLD_PX &&
      options.directions().includes(direction)
    ) {
      options.onDismiss();
    }
  }

  function onPointerCancel() {
    reset();
  }

  return {
    offset,
    style: () => {
      const current = offset();
      if (!current) return {};
      return {
        transform: `translate3d(${current.x}px, ${current.y}px, 0)`,
        transition: "none",
      };
    },
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
  };
}
