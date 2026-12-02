import { omit } from "solid-js";
import type { SliderTrackProps } from "./SliderTrack.types";
import { cn } from "~/utils";
import { classes } from "./SliderTrack.styles";
import { useSliderContext } from "../Slider";

export const SliderTrack = (props: SliderTrackProps) => {
  const ctx = useSliderContext();

  const others = omit(props, "class");

  return (
    <div
      data-slot="slider-track"
      data-orientation={ctx.orientation()}
      ref={ctx.setTrackRef}
      class={[cn(classes, props.class)]}
      {...others}
    />
  );
};
