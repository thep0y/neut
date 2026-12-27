import { createEffect, createSignal, omit } from "solid-js";
import { cn, createRefEffect } from "~/utils";
import { useMessageScrollerContext } from "../message-scroller.context";
import type { MessageScrollerItemProps } from "../message-scroller.types";

/**
 * 一行（消息 / marker / 分隔等）。必须包裹 content 的每个直接子节点，
 * 引擎据此测量、锚定、保位与跳转。
 */
export function MessageScrollerItem(props: MessageScrollerItemProps) {
  const ctx = useMessageScrollerContext("MessageScrollerItem");
  const [element, setElement] = createSignal<HTMLElement>();
  const ref = createRefEffect((el) => {
    setElement(el);
    return () => setElement(undefined);
  });
  createEffect(
    () => ({ element: element(), messageId: props.messageId }),
    (state) => {
      if (!state.element) return;
      return ctx.registerItem({
        id: state.messageId,
        element: state.element,
      });
    },
  );
  const rest = omit(props, "class", "messageId", "scrollAnchor");

  return (
    <div
      {...rest}
      ref={ref}
      data-slot="message-scroller-item"
      data-message-id={props.messageId}
      data-scroll-anchor={props.scrollAnchor === true ? "true" : "false"}
      class={[
        cn(
          "min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]",
          props.class,
        ),
      ]}
    />
  );
}
