import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { MessageGroupProps } from "./MessageGroup.types";

/** 堆叠同一发送者的连续消息 */
export function MessageGroup(props: MessageGroupProps) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      {...rest()}
      data-slot="message-group"
      class={[clsx("flex min-w-0 flex-col gap-2", props.class)]}
    />
  );
}
