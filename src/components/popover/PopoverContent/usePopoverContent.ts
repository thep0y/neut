import { createEffect, createMemo, createSignal } from "solid-js";
import { useEscapeLayer } from "~/hooks";
import {
  isInsideFloatingLayer,
  NESTED_FLOATING_CONTENT_SELECTOR,
} from "~/utils";
import { createPositioner, type Positioner } from "~/lib";
import { usePopoverContext } from "../Popover/Popover.context";
import {
  createPopoverMiddleware,
  toPopoverPlacement,
} from "./PopoverContent.utils";
import type { PopoverContentProps } from "./PopoverContent.types";

export interface UsePopoverContentResult {
  ctx: ReturnType<typeof usePopoverContext>;
  pos: Positioner;
  isVisible: () => boolean;
  /** 驱动 data-open/data-closed 的动画状态；打开时比 isVisible 晚一帧。 */
  animationState: () => "open" | "closed";
}

export function usePopoverContent(
  props: () => PopoverContentProps,
): UsePopoverContentResult {
  const ctx = usePopoverContext("PopoverContent");

  useEscapeLayer({
    enabled: ctx.open,
    onEscape: (event) => ctx.closePopover("escape-key", event),
  });

  const pos = createPositioner(ctx.reference, ctx.floating, {
    placement: () =>
      toPopoverPlacement(
        props().side ?? "bottom",
        props().align ?? "center",
        props().dir,
      ),
    strategy: "fixed",
    middleware: () =>
      createPopoverMiddleware({
        sideOffset: props().sideOffset ?? 4,
        alignOffset: props().alignOffset ?? 0,
        collisionPadding: props().collisionPadding ?? 8,
      }),
  });

  const isVisible = createMemo(() => ctx.open() && !pos.referenceHidden());

  // 打开时延迟一帧再触发动画 class，给定位计算留出时间。
  const [animationState, setAnimationState] = createSignal<"open" | "closed">(
    "closed",
  );

  createEffect(
    // 动画状态跟 open 走，而不是 middlewareData.hide：referenceHidden 只影响
    // 可见性/定位，不应让 Presence 无法进入 open 状态。
    () => ctx.open(),
    (visible) => {
      if (!visible) {
        setAnimationState("closed");
        return;
      }
      const raf = requestAnimationFrame(() => setAnimationState("open"));
      return () => cancelAnimationFrame(raf);
    },
  );

  // 打开期间绑定 document 级监听：点击外部关闭（Escape 走 useEscapeLayer 的层栈）。
  createEffect(
    () => ctx.open(),
    (isOpen) => {
      if (!isOpen) return;

      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as Node;
        const insideNestedFloating = isInsideFloatingLayer(
          target,
          NESTED_FLOATING_CONTENT_SELECTOR,
        );
        if (
          !insideNestedFloating &&
          !ctx.reference()?.contains(target) &&
          !ctx.floating()?.contains(target)
        ) {
          // 不能 stopPropagation：document capture 阶段拦截会让页面其他元素
          // 收不到 pointerdown（Slider/Resizable/第三方拖拽全部失效）。
          ctx.closePopover("outside-press", e);
        }
      };

      document.addEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
      return () =>
        document.removeEventListener("pointerdown", onPointerDown, {
          capture: true,
        });
    },
  );

  return { ctx, pos, isVisible, animationState };
}
