import { Dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { mergeRefs } from "~/utils";
import { usePopoverTrigger } from "./usePopoverTrigger";
import type { PopoverTriggerProps } from "./PopoverTrigger.types";

export const PopoverTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: PopoverTriggerProps<T>,
) => {
  const { ctx, isDisabled, attachListeners } = usePopoverTrigger(() => props);

  return (
    <Dynamic
      {...props}
      component={(props.component as ValidComponent) ?? Button<"button">}
      ref={mergeRefs(ctx.setReference, props.ref, attachListeners)}
      disabled={isDisabled()}
      data-slot="popover-trigger"
      aria-haspopup="dialog"
      aria-expanded={(ctx.open() === undefined ? undefined : typeof ctx.open() === "boolean" ? (ctx.open() ? "true" : "false") : ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
    />
  );
};
