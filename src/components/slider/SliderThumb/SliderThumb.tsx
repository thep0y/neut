import { omit } from "solid-js";
import type { SliderThumbProps } from "./SliderThumb.types";
import { callEventHandler, cn } from "~/utils";
import { classes } from "./SliderThumb.styles";
import { useSliderThumb } from "./useSliderThumb";
import { useSliderContext } from "../Slider";

export const SliderThumb = (props: SliderThumbProps) => {
  const ctx = useSliderContext();

  const others = omit(
    props,
    "index",
    "class",
    "style",
    "onKeyDown",
    "onFocus",
    "role",
    "tabindex",
    "aria-valuemin",
    "aria-valuemax",
    "aria-valuenow",
    "aria-orientation",
    "aria-disabled",
    "data-slot",
    "data-index",
    "data-orientation",
    "data-disabled",
  );

  // 传访问器而不是值：thumb 的 index 来自 <For>，在组件体里直接读 props.index
  // 会被判为未跟踪读取。
  const { positionStyle, handleKeyDown, value } = useSliderThumb(
    () => props.index,
  );

  return (
    <div
      data-slot="slider-thumb"
      data-index={props.index}
      data-orientation={ctx.orientation()}
      data-disabled={
        ctx.disabled() === undefined
          ? undefined
          : ctx.disabled()
            ? "true"
            : "false"
      }
      // 滑块语义：屏幕阅读器要能读出当前值与范围（对齐 Base UI / Radix 的 ARIA）
      role="slider"
      aria-valuemin={ctx.min()}
      aria-valuemax={ctx.max()}
      aria-valuenow={value()}
      aria-orientation={ctx.orientation()}
      aria-disabled={
        ctx.disabled() === undefined
          ? undefined
          : ctx.disabled()
            ? "true"
            : "false"
      }
      // role="slider" 是可交互角色，必须可聚焦（biome 的 useFocusableInteractive）
      tabindex={ctx.disabled() ? -1 : 0}
      class={[cn(classes, props.class)]}
      style={{ ...positionStyle(), ...(props.style as object) }}
      onKeyDown={(event) => {
        callEventHandler(props.onKeyDown, event);
        if (!event.defaultPrevented) handleKeyDown(event);
      }}
      onFocus={(event) => {
        callEventHandler(props.onFocus, event);
        ctx.setActiveThumbIndex(props.index);
      }}
      {...others}
    />
  );
};
