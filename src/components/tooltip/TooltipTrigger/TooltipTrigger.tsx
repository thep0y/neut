import { Dynamic, type ValidComponent } from "@solidjs/web";

import { useTooltipTrigger } from "./useTooltipTrigger";
import type { TooltipTriggerProps } from "./TooltipTrigger.types";

import { Button } from "~/components/button";
import { createRefEffect, mergeRefs } from "~/utils";

export const TooltipTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: TooltipTriggerProps<T>,
) => {
  const { ctx, attachListeners } = useTooltipTrigger();
  const attachRef = createRefEffect(attachListeners);

  return (
    <Dynamic
      {...props}
      component={(props.component as ValidComponent) ?? Button<"button">}
      ref={mergeRefs(ctx.setReference, props.ref, attachRef)}
      aria-describedby={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
      // data-disabled={props.disabled ? "" : undefined}
    />
  );
};
