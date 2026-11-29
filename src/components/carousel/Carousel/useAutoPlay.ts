import { type Accessor, createEffect, createSignal, onSettled } from "solid-js";

export interface UseAutoPlayOptions {
  enabled: Accessor<boolean>;
  interval: Accessor<number>;
  scrollNext: () => void;
  /** 轮播根元素；用于 hover/focus 暂停 */
  root: Accessor<HTMLElement | undefined>;
}

/**
 * 自动播放。
 *
 * - enabled / interval 是响应式 accessor，运行中修改会重建定时器；
 * - hover / focus 时暂停，离开后恢复；
 * - 页面隐藏或用户偏好 reduced motion 时暂停（WCAG 2.2.2）。
 */
export function useAutoPlay(options: UseAutoPlayOptions) {
  const [hovered, setHovered] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const [pageVisible, setPageVisible] = createSignal(
    typeof document === "undefined" ? true : !document.hidden,
  );
  const [reducedMotion, setReducedMotion] = createSignal(false);

  createEffect(
    () => options.root(),
    (root) => {
      if (!root) return;
      const onEnter = () => setHovered(true);
      const onLeave = () => setHovered(false);
      const onFocusIn = () => setFocused(true);
      const onFocusOut = () => setFocused(false);
      root.addEventListener("pointerenter", onEnter);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("focusin", onFocusIn);
      root.addEventListener("focusout", onFocusOut);
      return () => {
        root.removeEventListener("pointerenter", onEnter);
        root.removeEventListener("pointerleave", onLeave);
        root.removeEventListener("focusin", onFocusIn);
        root.removeEventListener("focusout", onFocusOut);
      };
    },
  );

  onSettled(() => {
    if (typeof document === "undefined") return;
    const onVisibilityChange = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  });

  onSettled(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const onChange = () => setReducedMotion(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  });

  createEffect(
    () => ({
      enabled: options.enabled(),
      interval: options.interval(),
      paused: hovered() || focused() || !pageVisible() || reducedMotion(),
    }),
    (state) => {
      if (!state.enabled || state.paused) return;
      const timer = setInterval(options.scrollNext, state.interval);
      return () => clearInterval(timer);
    },
  );
}
