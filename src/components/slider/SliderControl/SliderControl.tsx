import { omit, createMemo } from "solid-js";
import type { SliderControlProps } from "./SliderControl.types";
import { callEventHandler, clsx } from "~/utils";
import { classes } from "./SliderControl.styles";
import { useSliderControl } from "./useSliderControl";
import { useSliderContext } from "../Slider";

export const SliderControl = (props: SliderControlProps) => {
  const ctx = useSliderContext();

  const others = createMemo(() => ({
    ...omit(props, "class", "onPointerDown", "onPointerMove", "onPointerUp"),
  }));

  const { handlePointerDown, handlePointerMove, handlePointerUp } =
    useSliderControl();

  return (
    <div
      data-slot="slider-control"
      data-orientation={ctx.orientation()}
      data-disabled={
        ctx.disabled() === undefined
          ? undefined
          : ctx.disabled()
            ? "true"
            : "false"
      }
      onPointerDown={(event) => {
        callEventHandler(props.onPointerDown, event);
        if (!event.defaultPrevented) handlePointerDown(event);
      }}
      onPointerMove={(event) => {
        callEventHandler(props.onPointerMove, event);
        if (!event.defaultPrevented) handlePointerMove(event);
      }}
      onPointerUp={(event) => {
        callEventHandler(props.onPointerUp, event);
        if (!event.defaultPrevented) handlePointerUp(event);
      }}
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
