import { onCleanup, omit } from "solid-js";
import { clsx } from "~/utils";
import { useMessageScrollerContext } from "../message-scroller.context";
import type { MessageScrollerContentProps } from "../message-scroller.types";

/**
 * 会话容器：承载各行，并作为新消息的 live region。
 * 末尾的内部 spacer 由引擎按需设置高度，让靠近结尾的锚定行也能滚到顶部。
 */
export function MessageScrollerContent(props: MessageScrollerContentProps) {
  const ctx = useMessageScrollerContext("MessageScrollerContent");
  const rest = omit(props, "class", "aria-busy", "spacerClassName", "role", "aria-relevant", "children");

  return (
    <div
      {...rest}
      ref={(el) => {
        ctx.setContent(el);
        onCleanup(() => ctx.setContent(undefined));
      }}
      data-slot="message-scroller-content"
      role={props.role ?? "log"}
      aria-relevant={(props["aria-relevant"] ?? "additions" === undefined ? undefined : typeof props["aria-relevant"] ?? "additions" === "boolean" ? (props["aria-relevant"] ?? "additions" ? "true" : "false") : props["aria-relevant"] ?? "additions")}
      aria-busy={(props["aria-busy"] === undefined ? undefined : typeof props["aria-busy"] === "boolean" ? (props["aria-busy"] ? "true" : "false") : props["aria-busy"])}
      class={[clsx("flex h-max min-h-full flex-col gap-6", props.class)]}
    >
      {props.children}
      <div
        ref={(el) => {
          ctx.setSpacer(el);
          onCleanup(() => ctx.setSpacer(undefined));
        }}
        aria-hidden="true"
        data-message-scroller-spacer=""
        hidden
        class={props.spacerClassName}
      />
    </div>
  );
}
