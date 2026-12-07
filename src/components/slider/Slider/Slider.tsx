import { For, omit, merge } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SliderProps } from "./Slider.types";
import { cn } from "~/utils";
import { classes } from "./Slider.styles";
import { SliderControl } from "../SliderControl";
import { SliderTrack } from "../SliderTrack";
import { SliderIndicator } from "../SliderIndicator";
import { SliderThumb } from "../SliderThumb";
import { useSlider } from "./useSlider";
import { SliderContext } from "./Slider.context";

export const Slider = <T extends number | number[]>(props: SliderProps<T>) => {
  const merged = merge(
    {
      orientation: "horizontal",
      dir: "ltr",
      max: 100,
      min: 0,
      step: 1,
      disabled: false,
    } as const,
    props,
  );

  const others = omit(
    merged,
    "defaultValue",
    "value",
    "max",
    "min",
    "step",
    "orientation",
    "dir",
    "onValueChange",
    "disabled",
    "class",
    "children",
  );

  // 组合式用法（shadcn 风格）由调用方提供 SliderControl/Thumb，此时才能给
  // 每个 thumb 单独命名；不传 children 时组件自动布局，并用根 aria-label
  // 给每个 thumb 合成名称（role="slider" 必须有可访问名称）。
  const hasChildren = () => (props as { children?: unknown }).children != null;
  const thumbLabel = (index: number) => {
    const label = merged["aria-label"];
    if (!label) return undefined;
    const count = context.values().length;
    return count > 1 ? `${label} ${index + 1}` : label;
  };
  const thumbLabelledBy = () =>
    merged["aria-label"] === undefined ? merged["aria-labelledby"] : undefined;
  const hasAccessibleName = () =>
    merged["aria-label"] !== undefined ||
    merged["aria-labelledby"] !== undefined;

  const { context } = useSlider({
    get local() {
      return merged;
    },
  });

  return (
    <SliderContext value={context}>
      <div
        data-slot="slider"
        data-orientation={merged.orientation}
        role={hasAccessibleName() ? "group" : undefined}
        dir={merged.dir}
        class={[cn(classes, merged.class)]}
        {...others}
      >
        {hasChildren() ? (
          (props as { children?: JSX.Element }).children
        ) : (
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
            </SliderTrack>

            <For each={Array.from({ length: context.values().length })}>
              {(_, idx) => (
                <SliderThumb
                  index={idx()}
                  aria-label={thumbLabel(idx())}
                  aria-labelledby={thumbLabelledBy()}
                />
              )}
            </For>
          </SliderControl>
        )}
      </div>
    </SliderContext>
  );
};
