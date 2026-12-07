import { omit } from "solid-js";
import { cn } from "~/utils";
import { bubbleVariants } from "./Bubble.styles";
import type { BubbleProps } from "./Bubble.types";

/** 对话气泡根容器：驱动变体与对齐（气泡内的内容放在直接子级 BubbleContent） */
export function Bubble(props: BubbleProps) {
  const variant = () => props.variant ?? "default";
  const align = () => props.align ?? "start";
  const rest = omit(props, "variant", "align", "class", "children");

  return (
    <div
      {...rest}
      data-slot="bubble"
      data-variant={variant()}
      data-align={align()}
      class={[cn(bubbleVariants({ variant: variant() }), props.class)]}
    >
      {props.children}
    </div>
  );
}
