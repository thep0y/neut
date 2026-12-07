import { omit } from "solid-js";
import { cn } from "~/utils";
import type { MessageContentProps } from "./MessageContent.types";

/** 包裹 header、消息主体与 footer；align=end 时让子级贴到末端 */
export function MessageContent(props: MessageContentProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="message-content"
      class={[
        cn(
          "flex w-full min-w-0 flex-col gap-2.5 break-words group-data-[align=end]/message:*:data-slot:self-end",
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
}
