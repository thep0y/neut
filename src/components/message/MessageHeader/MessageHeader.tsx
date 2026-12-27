import { omit } from "solid-js";
import { cn } from "~/utils";
import type { MessageHeaderProps } from "./MessageHeader.types";

/** 消息上方的内容（如发送者名），始终对齐到 start */
export function MessageHeader(props: MessageHeaderProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="message-header"
      class={[
        cn(
          "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0 self-start!",
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
}
