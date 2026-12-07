import { omit } from "solid-js";
import { cn } from "~/utils";
import type { MessageProps } from "./Message.types";

/** 单条消息的行布局：负责头像、对齐、header、footer 的排布 */
export function Message(props: MessageProps) {
  const align = () => props.align ?? "start";
  const rest = omit(props, "align", "class", "children");

  return (
    <div
      {...rest}
      data-slot="message"
      data-align={align()}
      class={[
        cn(
          "group/message relative flex w-full min-w-0 gap-2 text-sm data-[align=end]:flex-row-reverse",
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
}
