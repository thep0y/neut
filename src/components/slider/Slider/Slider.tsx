import { For, omit } from "solid-js";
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
  const orientation = () => props.orientation ?? "horizontal";
  const dir = () => props.dir ?? "ltr";
  const max = () => props.max ?? 100;
  const min = () => props.min ?? 0;
  const step = () => props.step ?? 1;
  const disabled = () => props.disabled ?? false;

  const others = omit(
    props,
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
  const hasChildren = () => props.children != null && props.children !== false;
  const thumbLabel = (index: number) => {
    const label = props["aria-label"];
    if (!label) return undefined;
    const count = context.values().length;
    return count > 1 ? `${label} ${index + 1}` : label;
  };
  const thumbLabelledBy = () =>
    props["aria-label"] === undefined ? props["aria-labelledby"] : undefined;
  const hasAccessibleName = () =>
    props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined;

  const { context } = useSlider({
    local: {
      get defaultValue() {
        return props.defaultValue;
      },
      get value() {
        return props.value;
      },
      get max() {
        return max();
      },
      get min() {
        return min();
      },
      get step() {
        return step();
      },
      get orientation() {
        return orientation();
      },
      get dir() {
        return dir();
      },
      get disabled() {
        return disabled();
      },
      get onValueChange() {
        return props.onValueChange;
      },
    },
  });

  return (
    <SliderContext value={context}>
      <div
        data-slot="slider"
        data-orientation={orientation()}
        role={hasAccessibleName() ? "group" : undefined}
        dir={dir()}
        class={[cn(classes, props.class)]}
        {...others}
      >
        {hasChildren() ? (
          props.children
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
