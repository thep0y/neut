import { omit } from "solid-js";
import { cn } from "~/utils";
import type { MessageAvatarProps } from "./MessageAvatar.types";

/**
 * 头像槽：贴消息底部；当消息带 MessageFooter 时上移，与消息主体对齐。
 */
export function MessageAvatar(props: MessageAvatarProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="message-avatar"
      class={[
        cn(
          "flex w-fit min-w-8 shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted group-has-data-[slot=message-footer]/message:-translate-y-8",
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
}
