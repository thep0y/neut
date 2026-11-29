import { type Accessor, createContext, useContext } from "solid-js";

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

export const SliderContext = createContext<SliderContextValue | null>(null);

export const useSliderContext = () => {
  const ctx = useContext(SliderContext);
  if (!ctx) {
    throw new Error("useSliderContext 必须用在 <Slider> 内部");
  }

  return ctx;
};
