import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";

import { useTooltipTrigger } from "./useTooltipTrigger";
import type { TooltipTriggerProps } from "./TooltipTrigger.types";

import { Button } from "~/components/button";
import { createRefEffect, mergeRefs, forwardRef } from "~/utils";

export const TooltipTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: TooltipTriggerProps<T>,
) => {
  const { ctx, attachListeners } = useTooltipTrigger();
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
      aria-describedby={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
      // data-disabled={props.disabled ? "" : undefined}
    />
  );
};
