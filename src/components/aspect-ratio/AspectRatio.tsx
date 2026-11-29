import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { classes } from "./AspectRatio.styles";
import type { AspectRatioProps } from "./AspectRatio.types";

export const AspectRatio = (props: AspectRatioProps) => {
  const others = createMemo(() => ({
    ...omit(props, "ratio", "class", "style"),
  }));

  return (
    <div
      data-slot="aspect-ratio"
      class={[clsx(classes, props.class)]}
      {...others()}
      // 放在 spread 之后：用户 style 里其它属性可以生效，但 --ratio 必须保留。
      style={{ "--ratio": props.ratio, ...(props.style as object) }}
    />
  );
};
