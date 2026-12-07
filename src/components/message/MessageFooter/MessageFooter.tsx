import { omit } from "solid-js";
import { cn } from "~/utils";
import type { MessageFooterProps } from "./MessageFooter.types";

/** 消息下方的内容（状态、操作），随消息一侧对齐 */
export function MessageFooter(props: MessageFooterProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="message-footer"
      class={[
        cn(
          "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0 group-data-[align=end]/message:justify-end",
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
}
