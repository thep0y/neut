import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { callEventHandler, dataBoolean, forwardRef, mergeRefs } from "~/utils";
import { usePopoverTrigger } from "./usePopoverTrigger";
import type { PopoverTriggerProps } from "./PopoverTrigger.types";

export const PopoverTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: PopoverTriggerProps<T>,
) => {
  const { ctx, isDisabled, handleClick, handleKeyDown } = usePopoverTrigger(
    () => props,
  );
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );
  const rest = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "onClick",
    "onKeyDown",
  );

  return (
    <Component
      {...rest}
      ref={mergeRefs(
        ctx.setReference,
        forwardRef(() => props.ref),
      )}
      onClick={(event: MouseEvent) => {
        callEventHandler(props.onClick, event);
        if (!event.defaultPrevented) handleClick(event);
      }}
      onKeyDown={(event: KeyboardEvent) => {
        callEventHandler(props.onKeyDown, event);
        if (!event.defaultPrevented) handleKeyDown(event);
      }}
      disabled={isDisabled()}
      data-slot="popover-trigger"
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
    />
  );
};
