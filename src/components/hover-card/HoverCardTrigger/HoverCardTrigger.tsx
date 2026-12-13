import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { createRefEffect, mergeRefs, forwardRef } from "~/utils";
import { useHoverCardTrigger } from "./useHoverCardTrigger";
import type { HoverCardTriggerProps } from "../hover-card.types";

/** 默认渲染无样式的 <a>;需要按钮/链接样式时用 `component={Button}` 指定 */
export const HoverCardTrigger = <T extends ValidComponent = "a">(
  props: HoverCardTriggerProps<T>,
) => {
  const rest = omit(props, "delay", "closeDelay", "disabled", "component");

  const { ctx, attachListeners } = useHoverCardTrigger({
    delay: () => props.delay,
    closeDelay: () => props.closeDelay,
    disabled: () => props.disabled,
  });
  const attachRef = createRefEffect(attachListeners);
  const Component = dynamic(() => (props.component as ValidComponent) ?? "a");

  return (
    <Component
      {...rest}
      ref={mergeRefs(
        ctx.setReference,
        forwardRef(() => props.ref),
        attachRef,
      )}
      data-slot="hover-card-trigger"
      data-state={ctx.open() ? "open" : "closed"}
      data-popup-open={ctx.open() ? "" : undefined}
      aria-describedby={
        [
          (props as { "aria-describedby"?: string })["aria-describedby"],
          ctx.open() ? ctx.contentId : undefined,
        ]
          .filter((id): id is string => typeof id === "string" && id.length > 0)
          .join(" ") || undefined
      }
    />
  );
};
