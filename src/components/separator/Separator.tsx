import { omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import { classes } from "./Separator.styles";
import type { SeparatorProps } from "./Separator.types";

export const Separator = (props: SeparatorProps) => {
  const merged = mergeDefaults({ orientation: "horizontal" } as const, props);
  const others = createMemo(() => ({
    ...omit(merged, "orientation", "decorative", "class"),
  }));

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: role 为 separator 时支持 aria-orientation
    <div
      data-slot="separator"
      role={merged.decorative ? "none" : "separator"}
      aria-orientation={merged.decorative ? undefined : merged.orientation}
      data-orientation={merged.orientation}
      data-horizontal={merged.orientation === "horizontal" ? "" : undefined}
      data-vertical={merged.orientation === "vertical" ? "" : undefined}
      class={[clsx(classes, merged.class)]}
      {...others()}
    />
  );
};
