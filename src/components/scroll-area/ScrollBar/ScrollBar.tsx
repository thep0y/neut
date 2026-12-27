import { createMemo, createSignal, omit } from "solid-js";
import type { ScrollBarProps } from "./ScrollBar.types";
import { callEventHandler, cn } from "~/utils";
import { useScrollAreaContext } from "../ScrollArea";
import {
  computeAriaValueNow,
  computeThumbStyle,
  isScrollBarVisible,
  isVertical,
} from "./ScrollBar.utils";
import { useScrollBarInteraction } from "./useScrollBarInteraction";

/**
 * 自定义滚动条。
 *
 * 职责边界（SRP）：
 * - 数值/几何换算 → `ScrollBar.utils.ts`（纯函数，可独立单测）
 * - 指针/键盘事件 → `useScrollBarInteraction.ts`
 * - 本文件只负责：从 Context 读取指标、组装状态、渲染 DOM 与样式
 */
export const ScrollBar = (props: ScrollBarProps) => {
  const ctx = useScrollAreaContext();

  const orientation = () => props.orientation ?? "vertical";

  const others = omit(
    props,
    "orientation",
    "class",
    "onPointerDown",
    "onKeyDown",
    "onFocusIn",
    "onFocusOut",
  );

  const [trackEl, setTrackEl] = createSignal<HTMLDivElement>();
  const [active, setActive] = createSignal(false);
  const [focused, setFocused] = createSignal(false);

  const isVerticalAxis = () => isVertical(orientation());

  const metrics = createMemo(() =>
    isVerticalAxis() ? ctx.vertical() : ctx.horizontal(),
  );

  /** 滑块内联样式：先夹住最小长度，再重算位移避免溢出 track */
  const thumbStyle = createMemo(() => {
    const el = trackEl();
    const trackSize = el
      ? isVerticalAxis()
        ? el.clientHeight
        : el.clientWidth
      : 0;
    const rtl =
      !!el && !isVerticalAxis() && getComputedStyle(el).direction === "rtl";
    return computeThumbStyle(orientation(), metrics(), trackSize, rtl);
  });

  const ariaValueNow = createMemo(() => computeAriaValueNow(metrics()));
  const scrollable = () => metrics().scrollable;

  const visible = createMemo(
    () =>
      isScrollBarVisible(
        ctx.hovering(),
        ctx.dragging(),
        orientation(),
        active(),
      ) || focused(),
  );

  const interaction = useScrollBarInteraction({
    track: trackEl,
    viewport: ctx.viewportRef,
    orientation,
    onDragChange: (dragging) => {
      ctx.setDragging(dragging ? orientation() : null);
      setActive(dragging);
    },
  });

  return (
    <div
      ref={setTrackEl}
      data-slot="scroll-area-scrollbar"
      // WCAG 4.1.2: expose as scrollbar widget
      role="scrollbar"
      aria-controls={ctx.viewportId}
      aria-orientation={orientation()}
      aria-valuenow={ariaValueNow()}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-hidden={scrollable() ? undefined : "true"}
      tabindex={scrollable() ? 0 : -1}
      onPointerDown={(event) => {
        callEventHandler(props.onPointerDown, event);
        if (!event.defaultPrevented) interaction.onTrackPointerDown(event);
      }}
      onKeyDown={(event) => {
        callEventHandler(props.onKeyDown, event);
        if (!event.defaultPrevented) interaction.onKeyDown(event);
      }}
      onFocusIn={(event) => {
        callEventHandler(props.onFocusIn, event);
        setFocused(true);
      }}
      onFocusOut={(event) => {
        callEventHandler(props.onFocusOut, event);
        setFocused(false);
      }}
      data-orientation={orientation()}
      data-hovering={ctx.hovering() ? "" : undefined}
      class={[
        cn(
          // Layout
          "absolute touch-none select-none transition-opacity duration-150",
          // Opacity — visible on hover/drag, hidden otherwise
          visible() ? "opacity-100" : "opacity-0",
          // Axis-specific positioning & size
          isVerticalAxis()
            ? "right-0 top-0 h-full w-2.5 border-l border-l-transparent p-px flex flex-col"
            : "bottom-0 left-0 w-full h-2.5 border-t border-t-transparent p-px flex flex-row",
          // Keyboard focus ring
          "outline-none focus-visible:ring-2 focus-visible:ring-neutral-400/70 dark:focus-visible:ring-neutral-500/70",
          props.class,
        ),
      ]}
      {...others}
    >
      <div
        data-slot="scroll-area-thumb"
        onPointerDown={interaction.onThumbPointerDown}
        data-orientation={orientation()}
        class={cn(
          "relative rounded-full bg-border",
          // Hover / active state
          "hover:bg-neutral-400 dark:hover:bg-white/30",
          active() ? "bg-neutral-500 dark:bg-white/40" : "",
          "transition-colors duration-100",
          // Ensure thumb is always reachable
          isVerticalAxis() ? "min-h-5 w-full" : "min-w-5 h-full",
        )}
        style={thumbStyle()}
      />
    </div>
  );
};
