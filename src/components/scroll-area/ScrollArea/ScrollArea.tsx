import { createSignal, createUniqueId, omit, createMemo } from "solid-js";
import type { ScrollAreaProps } from "./ScrollArea.types";
import { callEventHandler, clsx } from "~/utils";
import { ScrollBar } from "../ScrollBar";
import { ScrollAreaContext } from "./ScrollArea.context";
import { useScrollAreaMetrics } from "./useScrollAreaMetrics";

/**
 * 自定义滚动容器。
 *
 * 职责边界（SRP）：
 * - 指标采集（scroll / resize）→ `useScrollAreaMetrics.ts`
 * - 尺寸换算 → `ScrollArea.utils.ts`
 * - 滚动条交互 → `ScrollBar/`
 * - 本文件只负责：组合 Provider、渲染视口 DOM 与样式
 */
export const ScrollArea = (props: ScrollAreaProps) => {
  const others = createMemo(() => ({
    ...omit(
      props,
      "orientation",
      "class",
      "children",
      "aria-label",
      "onMouseEnter",
      "onMouseLeave",
    ),
  }));

  const [hovering, setHovering] = createSignal(false);
  const [dragging, setDragging] = createSignal<
    "vertical" | "horizontal" | null
  >(null);

  const metrics = useScrollAreaMetrics();
  const viewportId = `scroll-area-viewport-${createUniqueId()}`;

  const overflowClass = () => {
    if (props.orientation === "vertical") {
      return "overflow-y-scroll overflow-x-hidden";
    }
    if (props.orientation === "horizontal") {
      return "overflow-x-scroll overflow-y-hidden";
    }
    return "overflow-scroll";
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hover 只控制滚动条显隐，不承担交互语义
    <div
      data-slot="scroll-area"
      class={[clsx("relative", props.class)]}
      onMouseEnter={(event) => {
        callEventHandler(props.onMouseEnter, event);
        setHovering(true);
      }}
      onMouseLeave={(event) => {
        callEventHandler(props.onMouseLeave, event);
        setHovering(false);
      }}
      {...others()}
    >
      <ScrollAreaContext
        value={{
          hovering,
          viewportRef: metrics.viewportRef,
          dragging,
          setDragging,
          vertical: metrics.vertical,
          horizontal: metrics.horizontal,
          viewportId,
        }}
      >
        <div
          ref={metrics.setup}
          id={viewportId}
          data-slot="scroll-area-viewport"
          role="region"
          aria-label={props["aria-label"] ?? "Scrollable content"}
          class={clsx(
            "size-full rounded-[inherit] transition-[color,box-shadow] outline-none",
            // Native scrollbars hidden via CSS; custom ones provided below
            "scrollbar-none [&::-webkit-scrollbar]:hidden",
            // Focus ring — meets WCAG 2.4.7
            "focus-visible:ring-2 focus-visible:ring-offset-1",
            "focus-visible:ring-ring/50",
            overflowClass(),
          )}
        >
          {props.children}
        </div>
        <ScrollBar
          {...(props.orientation === undefined
            ? {}
            : { orientation: props.orientation })}
        />
      </ScrollAreaContext>
    </div>
  );
};
