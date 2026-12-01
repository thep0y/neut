import { createEffect, createMemo, createSignal } from "solid-js";
import { usePresence } from "~/hooks";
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
  // 与 Tooltip/Popover/菜单共用同一套 Presence：关闭后等 animationend 或
  // 300ms 兜底再卸载，避免 HoverCard 自己再维护一份退场状态机。
  const mounted = usePresence({
    visible: isVisible,
    element: contentElement,
    skipWhenNoAnimation: false,
  });

  return {
    ctx,
    pos,
    mounted,
    animationState,
    contentElement,
    setContentElement,
  };
}
