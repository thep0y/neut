import { For, omit, createMemo } from "solid-js";
import type { SliderProps } from "./Slider.types";
import { clsx, mergeDefaults } from "~/utils";
import { classes } from "./Slider.styles";
import { SliderControl } from "../SliderControl";
import { SliderTrack } from "../SliderTrack";
import { SliderIndicator } from "../SliderIndicator";
import { SliderThumb } from "../SliderThumb";
import { useSlider } from "./useSlider";
import { SliderContext } from "./Slider.context";

export const Slider = <T extends number | number[]>(props: SliderProps<T>) => {
  const merged = mergeDefaults(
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

  const others = createMemo(() => ({
    ...omit(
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
    ),
  }));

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
        dir={merged.dir}
        class={[clsx(classes, merged.class)]}
        {...others()}
      >
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
          </SliderTrack>

          <For each={Array.from({ length: context.values().length })}>
            {(_, idx) => <SliderThumb index={idx()} />}
          </For>
        </SliderControl>
      </div>
    </SliderContext>
  );
};
