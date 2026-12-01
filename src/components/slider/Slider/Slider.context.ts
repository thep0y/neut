import type { Accessor } from "solid-js";
import { createRequiredContext } from "~/utils/context";

interface SliderContextValue {
  values: Accessor<number[]>;
  min: Accessor<number>;
  max: Accessor<number>;
  step: Accessor<number>;
  orientation: Accessor<"horizontal" | "vertical">;
  dir: Accessor<"ltr" | "rtl">;
  disabled: Accessor<boolean>;
  activeThumbIndex: Accessor<number>;
  setActiveThumbIndex: (index: number) => void;
  updateValue: (
    index: number,
    value: number,
    event?: Event,
    reason?: "drag" | "keyboard",
  ) => void;
  trackRef: Accessor<HTMLDivElement | undefined>;
  setTrackRef: (el: HTMLDivElement) => void;
}

export const { Context: SliderContext, use: useSliderContextBase } =
  createRequiredContext<SliderContextValue>("Slider");

export const useSliderContext = (component = "Slider") =>
  useSliderContextBase(component);
