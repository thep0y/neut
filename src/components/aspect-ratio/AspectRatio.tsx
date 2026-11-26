import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { classes } from "./AspectRatio.styles";
import type { AspectRatioProps } from "./AspectRatio.types";

export const AspectRatio = (props: AspectRatioProps) => {
  const others = createMemo(() => ({ ...omit(props, "ratio", "class") }));

  return (
    <div
      data-slot="aspect-ratio"
      style={{ "--ratio": props.ratio }}
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
