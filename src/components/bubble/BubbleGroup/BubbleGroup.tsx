import { omit } from "solid-js";
import { cn } from "~/utils";
import type { BubbleGroupProps } from "./BubbleGroup.types";

/** 把同一发送者的连续气泡分组 */
export function BubbleGroup(props: BubbleGroupProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="bubble-group"
      class={[cn("flex min-w-0 flex-col gap-2", props.class)]}
    >
      {props.children}
    </div>
  );
}
