import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { createRefEffect, mergeRefs, dataBoolean, forwardRef } from "~/utils";
import { usePopoverTrigger } from "./usePopoverTrigger";
import type { PopoverTriggerProps } from "./PopoverTrigger.types";

export const PopoverTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: PopoverTriggerProps<T>,
) => {
  const { ctx, isDisabled, attachListeners } = usePopoverTrigger(() => props);
  const attachRef = createRefEffect(attachListeners);
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );

  return (
    <Component
      {...omit(props, "component")}
      ref={mergeRefs(
        ctx.setReference,
        forwardRef(() => props.ref),
        attachRef,
      )}
      disabled={isDisabled()}
      data-slot="popover-trigger"
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
    />
  );
};
