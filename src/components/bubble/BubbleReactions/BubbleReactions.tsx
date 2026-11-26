import { omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import { bubbleReactionsVariants } from "./BubbleReactions.styles";
import type { BubbleReactionsProps } from "./BubbleReactions.types";

/**
 * 贴在气泡边缘的回复/反应行。展示型 emoji 建议加 `role="img"` + `aria-label`，
 * 交互型则渲染 Button 并给纯图标按钮 aria-label。
 */
export function BubbleReactions(props: BubbleReactionsProps) {
  const merged = mergeDefaults(
    { side: "bottom", align: "end" } as const,
    props,
  );
  const rest = createMemo(() => ({
    ...omit(merged, "side", "align", "class"),
  }));

  return (
    <div
      {...rest()}
      data-slot="bubble-reactions"
      data-align={merged.align}
      data-side={merged.side}
      class={[
        clsx(
          bubbleReactionsVariants({ side: merged.side, align: merged.align }),
          merged.class,
        ),
      ]}
    />
  );
}
