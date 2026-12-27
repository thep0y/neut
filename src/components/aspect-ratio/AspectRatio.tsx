import { omit } from "solid-js";
import { cn } from "~/utils";
import { classes } from "./AspectRatio.styles";
import type { AspectRatioProps } from "./AspectRatio.types";

export const AspectRatio = (props: AspectRatioProps) => {
  const others = omit(props, "ratio", "class", "style", "children");

  return (
    <div
      data-slot="aspect-ratio"
      class={[cn(classes, props.class)]}
      {...others}
      // 用户 style 的其它属性生效，但显式 ratio 必须最后写入，避免被 --ratio 覆盖。
      style={{ ...(props.style as object), "--ratio": props.ratio }}
    >
      {props.children}
    </div>
  );
};
