import { type Accessor, createEffect, createSignal, untrack } from "solid-js";

/** 没有触发任何 CSS animation 时的兜底卸载延迟（ms） */
export const EXIT_FALLBACK_MS = 300;

export interface UsePresenceOptions {
  /** 逻辑上是否应该打开 */
  visible: Accessor<boolean>;
  /** 真正承载进出场动画的元素（没有它就无法等 animationend） */
  element: Accessor<HTMLElement | undefined>;
  /**
   * "这次关闭是否要跳过退场动画"（例如被同组的另一个浮层抢占，必须立即卸载
   * 以免两个浮层同时出现在屏幕上）。在 compute 阶段读取、apply 阶段消费。
   */
  suppressExitAnimation: Accessor<boolean>;
  /** Presence 消费后清除标记，保证只生效一次 */
  clearSuppressExitAnimation: () => void;
  /** 兜底卸载延迟，默认 300ms */
  fallbackMs?: number;
}

/**
 * 退场动画支持（Presence）：
 *
 * `visible` 从 true 变 false 时不立刻卸载节点——先让调用方把 `data-state` 切到
 * closed 触发退场动画，等内容元素自己的 `animationend` 触发后才把 `mounted`
 * 置 false，交给 `<Show>` 卸载。若动画永远不会触发（没装动画库、只用了
 * transition 而自定义样式里没有 @keyframes），则由兜底定时器收尾。
 *
 * 单次关闭只会卸载一次：animationend 与兜底定时器都由 effect 返回的 cleanup 回收。
 */
export function usePresence(options: UsePresenceOptions): Accessor<boolean> {
  const fallbackMs = options.fallbackMs ?? EXIT_FALLBACK_MS;
  // 初值只取一次快照（body 顶层读取不会被追踪），用 untrack 显式表达。
  const [mounted, setMounted] = createSignal(untrack(options.visible));

  let wasVisible: boolean | undefined;
  // compute 只读依赖；effect 里落 mounted 状态并接动画/兜底定时器。
  createEffect(
    () => ({
      visible: options.visible(),
      element: options.element(),
      suppress: options.suppressExitAnimation(),
    }),
    ({ visible, element, suppress }) => {
      const previous = wasVisible;
      wasVisible = visible;

      if (visible) {
        setMounted(true);
        return;
      }
      // 走到这里必然 !visible，无需再判一次；首次运行（previous === undefined）
      // 或元素还没挂载时直接卸载。
      if (!previous || !element) {
        setMounted(false);
        return;
      }
      if (suppress) {
        options.clearSuppressExitAnimation();
        setMounted(false);
        return;
      }

      const handleAnimationEnd = (event: AnimationEvent) => {
        // 忽略从子元素冒泡上来的 animationend，只认元素自己播放的那个动画
        if (event.target !== element) return;
        setMounted(false);
      };
      element.addEventListener("animationend", handleAnimationEnd);
      const fallback = window.setTimeout(() => setMounted(false), fallbackMs);
      return () => {
        element.removeEventListener("animationend", handleAnimationEnd);
        window.clearTimeout(fallback);
      };
    },
  );

  return mounted;
}
