import { omit, createMemo } from "solid-js";
import type { SliderControlProps } from "./SliderControl.types";
import { clsx } from "~/utils";
import { classes } from "./SliderControl.styles";
import { useSliderControl } from "./useSliderControl";
import { useSliderContext } from "../Slider";

export const SliderControl = (props: SliderControlProps) => {
  const ctx = useSliderContext();

  const others = createMemo(() => ({ ...omit(props, "class") }));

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
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
