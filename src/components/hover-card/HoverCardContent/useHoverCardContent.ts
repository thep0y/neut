import { createEffect, createMemo, createSignal, untrack } from "solid-js";
import {
  containingBlockOffset,
  createPositioner,
  flip,
  hide,
  offset,
  shift,
} from "~/lib";
import { toPlacement } from "~/lib";
import { useHoverCardContext } from "../hover-card.context";
import type { HoverCardContentProps } from "../hover-card.types";

/** 未触发 animationend 时的兜底卸载延迟 */
const EXIT_FALLBACK_MS = 300;

/**
 * HoverCardContent 的定位与挂载生命周期:
 * - createPositioner 用 offset/flip/shift/hide/containingBlockOffset 定位;
 * - 打开时延迟一帧再切 animationState,保证 transform-origin 已由最终
 *   placement 算好(否则缩放锚点会先落在错误的边);
 * - 关闭时靠 animationend(带兜底超时)再卸载,让退场动画播完。
 */
export function useHoverCardContent(props: () => HoverCardContentProps) {
  const ctx = useHoverCardContext("HoverCardContent");

  const pos = createPositioner(ctx.reference, ctx.floating, {
    placement: () =>
      toPlacement(
        props().side ?? "bottom",
        props().align ?? "center",
        props().dir,
      ),
    strategy: "fixed",
    middleware: () => [
      offset({
        mainAxis: props().sideOffset ?? 4,
        crossAxis: props().alignOffset ?? 4,
      }),
      flip(),
      shift({ padding: props().collisionPadding ?? 8 }),
      hide(),
      containingBlockOffset(),
    ],
  });

  const isVisible = createMemo(
    () => ctx.open() && !pos.middlewareData().hide?.referenceHidden,
  );

  const [animationState, setAnimationState] = createSignal<"open" | "closed">(
    "closed",
  );
  createEffect(
    () => isVisible(),
    (visible) => {
      if (!visible) {
        setAnimationState("closed");
        return;
      }
      const raf = requestAnimationFrame(() => setAnimationState("open"));
      return () => cancelAnimationFrame(raf);
    },
  );

  const [contentElement, setContentElement] = createSignal<HTMLElement>();
  /**
   * 退场动画是否已经结束。mounted 用 memo 派生（visible 变化必须同帧一致），
   * effect 只接动画/兜底定时器；回写 mounted 信号会触发 EFFECT_RELAY_TEAR。
   */
  const [exitDone, setExitDone] = createSignal(untrack(() => !isVisible()));
  const mounted = createMemo<boolean>((previous) => {
    if (isVisible()) return true;
    return !!previous && !exitDone();
  });

  let wasVisible: boolean | undefined;
  // compute 只读依赖；effect 里落 mounted 状态并接动画/兜底定时器。
  createEffect(
    () => ({ visible: isVisible(), element: contentElement() }),
    ({ visible, element }) => {
      const previous = wasVisible;
      wasVisible = visible;

      if (visible) {
        setExitDone(false);
        return;
      }
      if (!previous || !element) {
        setExitDone(true);
        return;
      }

      const handleAnimationEnd = (event: AnimationEvent) => {
        if (event.target !== element) return;
        setExitDone(true);
      };
      element.addEventListener("animationend", handleAnimationEnd);
      const fallback = window.setTimeout(
        () => setExitDone(true),
        EXIT_FALLBACK_MS,
      );
      return () => {
        element.removeEventListener("animationend", handleAnimationEnd);
        window.clearTimeout(fallback);
      };
    },
  );

  return {
    ctx,
    pos,
    mounted,
    animationState,
    contentElement,
    setContentElement,
  };
}
