import { omit, createMemo } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { clsx } from "~/utils";
import { bubbleContentClasses } from "./BubbleContent.styles";
import type { BubbleContentProps } from "./BubbleContent.types";

/**
 * 气泡内容，默认渲染 div，可用 `component` 换成 button / a 等交互元素
 * （变体样式通过 `[button,a]` 变体命中，并自带 focus ring）。
 */
export const BubbleContent = <T extends ValidComponent = "div">(
  props: BubbleContentProps<T>,
) => {
  // class / classList 必须显式摘出来并一起传给 Component：
  // `{...props}` 之后再写显式 `class=` 会用 node.className 覆盖掉 classList
  const others = createMemo(() => ({
    ...omit(props as BubbleContentProps, "component", "class"),
  }));
  const Component = dynamic(
    () => ((props as BubbleContentProps).component as ValidComponent) ?? "div",
  );

  return (
    <Component
      {...others()}
      data-slot="bubble-content"
      class={[clsx(bubbleContentClasses, (props as BubbleContentProps).class)]}
    />
  );
};
