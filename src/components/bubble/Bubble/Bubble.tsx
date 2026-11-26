import { merge, omit } from "solid-js";
import { clsx } from "~/utils";
import { bubbleVariants } from "./Bubble.styles";
import type { BubbleProps } from "./Bubble.types";

/** 对话气泡根容器：驱动变体与对齐（气泡内的内容放在直接子级 BubbleContent） */
export function Bubble(props: BubbleProps) {
  const merged = merge(
    { variant: "default", align: "start" } as const,
    props,
  );
  const rest = omit(merged, "variant", "align", "class");

  return (
    <div
      {...rest}
      data-slot="bubble"
      data-variant={merged.variant}
      data-align={merged.align}
      class={[clsx(bubbleVariants({ variant: merged.variant }), merged.class)]}
    />
  );
}
