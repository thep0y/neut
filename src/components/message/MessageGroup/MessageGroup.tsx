import { omit } from "solid-js";
import { cn } from "~/utils";
import type { MessageGroupProps } from "./MessageGroup.types";

/** 堆叠同一发送者的连续消息 */
export function MessageGroup(props: MessageGroupProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="message-group"
      class={[cn("flex min-w-0 flex-col gap-2", props.class)]}
    >
      {props.children}
    </div>
  );
}
