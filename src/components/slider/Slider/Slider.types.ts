import type { ChangeEventDetails } from "~/utils";
import type { BaseProps, PolymorphicProps } from "~/types";

export type SliderChangeReason = "drag" | "keyboard";
export type SliderChangeEventDetails = ChangeEventDetails<SliderChangeReason>;

interface BaseSliderProps<T> {
  defaultValue?: T;
  value?: T;
  min?: number;
  max?: number;
  step?: number;
  orientation?: "horizontal" | "vertical";
  /** 阅读方向；RTL 下水平滑块从右往左递增 */
  dir?: "ltr" | "rtl";
  /** 值变化；第二参对齐 Base UI 的 ChangeEventDetails */
  onValueChange?: (value: T, details: SliderChangeEventDetails) => void;
  disabled?: boolean;
}

export type SliderProps<T extends number | number[]> = PolymorphicProps<
  "div",
  BaseProps & BaseSliderProps<T>,
  false
>;
