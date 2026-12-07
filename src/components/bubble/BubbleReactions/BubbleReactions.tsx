import { omit } from "solid-js";
import { cn } from "~/utils";
import { bubbleReactionsVariants } from "./BubbleReactions.styles";
import type { BubbleReactionsProps } from "./BubbleReactions.types";

/**
 * 贴在气泡边缘的回复/反应行。展示型 emoji 建议加 `role="img"` + `aria-label`，
 * 交互型则渲染 Button 并给纯图标按钮 aria-label。
 */
export function BubbleReactions(props: BubbleReactionsProps) {
  const side = () => props.side ?? "bottom";
  const align = () => props.align ?? "end";
  const rest = omit(props, "side", "align", "class", "children");

  return (
    <div
      {...rest}
      data-slot="bubble-reactions"
      data-align={align()}
      data-side={side()}
      class={[
        cn(
          bubbleReactionsVariants({ side: side(), align: align() }),
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
}
