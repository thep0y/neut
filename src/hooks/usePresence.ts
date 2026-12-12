import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  untrack,
} from "solid-js";

export const EXIT_FALLBACK_MS = 300;
/** 自定义动画可能比默认兜底更长，留一点余量再强制卸载 */
const EXIT_WAIT_BUFFER_MS = 50;

function parseCssTimes(value: string | undefined): number[] {
  if (!value) return [];
  return value.split(",").map((part) => {
    const text = part.trim();
    const amount = Number.parseFloat(text);
    if (!Number.isFinite(amount)) return 0;
    if (text.endsWith("ms")) return amount;
    if (text.endsWith("s")) return amount * 1000;
    return 0;
  });
}

/**
 * 兜底时长：优先取元素自身的 animation/transition duration + delay，
 * 避免自定义动画比 300ms 更长时被 Presence 提前卸载。
 */
export function resolveExitWaitMs(
  element: HTMLElement,
  waitFor: "animation" | "transition" | undefined,
  fallbackMs: number,
): number {
  const style = getComputedStyle(element);
  const isTransition = waitFor === "transition";
  // animation-name:none / transition-property:none 时即使 duration 非零也没有动画，
  // 不应按 duration 白等，直接回退到 fallbackMs。
  if (
    isTransition
      ? style.transitionProperty === "none"
      : style.animationName === "none"
  ) {
    return fallbackMs;
  }
  const durations = parseCssTimes(
    isTransition ? style.transitionDuration : style.animationDuration,
  );
  const delays = parseCssTimes(
    isTransition ? style.transitionDelay : style.animationDelay,
  );
  const longest = durations.reduce(
    (max, duration, index) => Math.max(max, duration + (delays[index] ?? 0)),
    0,
  );
  return longest > 0 ? longest + EXIT_WAIT_BUFFER_MS : fallbackMs;
}

/**
 * 通用 Presence：`visible` 从 true 变 false 时先保留挂载，等待
 * animationend 或兜底定时器后再卸载，供 Popover/菜单等复用。
 */
export interface UsePresenceOptions {
  /** 逻辑上是否应该打开 */
  visible: Accessor<boolean>;
  /** 真正承载进出场动画的元素（没有它就无法等 animationend） */
  element: Accessor<HTMLElement | undefined>;
  /**
   * "这次关闭是否要跳过退场动画"（例如被同组的另一个浮层抢占，必须立即卸载
   * 以免两个浮层同时出现在屏幕上）。在 compute 阶段读取、apply 阶段消费。
   */
  suppressExitAnimation?: Accessor<boolean>;
  /** Presence 消费后清除标记，保证只生效一次 */
  clearSuppressExitAnimation?: () => void;
  /** 等待的事件类型，默认 animation；Drawer 用 transition */
  waitFor?: "animation" | "transition";
  /** 兜底卸载延迟，默认 300ms */
  fallbackMs?: number;
  /**
   * 元素没有实际运行的 CSS animation 时立即卸载，不为不存在的动画白等兜底。
   * jsdom 永远没有 CSS，测试里关闭即卸载；真实浏览器有 data-closed 动画时才等
   * animationend。菜单类浮层用 true，Tooltip 保持 false。
   */
  skipWhenNoAnimation?: boolean;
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
  /**
   * 退场动画是否已经结束。mounted 用 memo 派生（visible 变化时必须同帧一致），
   * effect 只负责接动画/兜底定时器并把 exitDone 置真；不要再回写 mounted
   * 信号，否则会触发 EFFECT_RELAY_TEAR。
   */
  // 初始值不读取 visible：首次 effect 会按 visible/element 状态收敛，
  // 避免在组件体里对 visible 做一次性快照。
  const [exitDone, setExitDone] = createSignal(false);
  const mounted = createMemo<boolean>((previous) => {
    if (options.visible()) return true;
    return !!previous && !exitDone();
  });

  let wasVisible: boolean | undefined;
  // compute 只读依赖；effect 里落 mounted 状态并接动画/兜底定时器。
  createEffect(
    // suppress 只标记"这次关闭要立即卸载"，不要在 compute 里读：apply 里
    // clear 它等于让 effect 写自己的依赖，会多跑一轮（EFFECT_WRITES_OWN_SOURCE，
    // 中间还会渲染一帧旧状态）。apply 阶段用 untrack 取当前值，只消费一次。
    () => ({ visible: options.visible(), element: options.element() }),
    ({ visible, element }) => {
      // SSR 没有退场动画，也不该在服务端写信号（Solid 2 SERVER_WRITE）。
      // mounted 本身由 visible 派生：visible=true 时已经是 true，关闭态保持 false。
      if (typeof window === "undefined") return;
      const previous = wasVisible;
      wasVisible = visible;

      if (visible) {
        setExitDone(false);
        return;
      }
      // 走到这里必然 !visible；首次运行（previous === undefined）或元素还没
      // 挂载时视为立即退出。
      if (!previous || !element) {
        setExitDone(true);
        return;
      }
      const suppress =
        options.suppressExitAnimation && untrack(options.suppressExitAnimation);
      if (suppress) {
        options.clearSuppressExitAnimation!();
        setExitDone(true);
        return;
      }

      if (options.skipWhenNoAnimation) {
        const style = getComputedStyle(element);
        const noMotion =
          options.waitFor === "transition"
            ? style.transitionDuration
                .split(",")
                .every((duration) => duration.trim() === "0s") ||
              style.transitionProperty === "none"
            : style.animationName === "none" || style.animationName === "";
        if (noMotion) {
          setExitDone(true);
          return;
        }
      }

      const isAnimation = options.waitFor !== "transition";
      const eventName = isAnimation ? "animationend" : "transitionend";
      // 关闭瞬间元素上可能还跑着入场动画；先等一个 animationstart 记录
      // 退场动画名，再只认这个名字的 animationend，避免入场 end 提前卸载。
      let sawStart =
        !isAnimation || (element.getAnimations?.().length ?? 0) === 0;
      let exitAnimationName: string | undefined;
      const handleStart = (event: Event) => {
        if (event.target !== element) return;
        sawStart = true;
        exitAnimationName = (event as AnimationEvent).animationName;
      };
      const handleEnd = (event: Event) => {
        // 忽略从子元素冒泡上来的结束事件，只认元素自己播放的那个动画
        if (event.target !== element) return;
        if (isAnimation) {
          if (!sawStart) return;
          const name = (event as AnimationEvent).animationName;
          if (exitAnimationName !== undefined && name !== exitAnimationName)
            return;
        }
        setExitDone(true);
      };
      if (isAnimation) element.addEventListener("animationstart", handleStart);
      element.addEventListener(eventName, handleEnd);
      const wait = resolveExitWaitMs(element, options.waitFor, fallbackMs);
      const fallback = window.setTimeout(() => setExitDone(true), wait);
      return () => {
        if (isAnimation)
          element.removeEventListener("animationstart", handleStart);
        element.removeEventListener(eventName, handleEnd);
        window.clearTimeout(fallback);
      };
    },
  );

  return mounted;
}
