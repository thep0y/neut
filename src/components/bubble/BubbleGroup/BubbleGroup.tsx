import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { BubbleGroupProps } from "./BubbleGroup.types";

/** 把同一发送者的连续气泡分组 */
export function BubbleGroup(props: BubbleGroupProps) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      {...rest()}
      data-slot="bubble-group"
      class={[clsx("flex min-w-0 flex-col gap-2", props.class)]}
    />
  );
}
