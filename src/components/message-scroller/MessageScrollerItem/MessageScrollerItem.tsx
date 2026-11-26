import { onCleanup, omit, createMemo } from "solid-js";
import { clsx, createRefEffect } from "~/utils";
import { useMessageScrollerContext } from "../message-scroller.context";
import type { MessageScrollerItemProps } from "../message-scroller.types";

/**
 * 一行（消息 / marker / 分隔等）。必须包裹 content 的每个直接子节点，
 * 引擎据此测量、锚定、保位与跳转。
 */
export function MessageScrollerItem(props: MessageScrollerItemProps) {
  const ctx = useMessageScrollerContext("MessageScrollerItem");
  const rest = createMemo(() => ({
    ...omit(props, "class", "messageId", "scrollAnchor"),
  }));

  return (
    <div
      {...rest()}
      ref={createRefEffect((el) => {
        const unregister = ctx.registerItem({
          id: props.messageId,
          element: el,
        });

        return unregister;
      })}
      data-slot="message-scroller-item"
      data-message-id={props.messageId}
      data-scroll-anchor={props.scrollAnchor === true ? "true" : "false"}
      class={[
        clsx(
          "min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]",
          props.class,
        ),
      ]}
    />
  );
}
