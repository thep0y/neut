// classlist-opt-out: Dynamic 的 component 是 Button（子组件会自己处理 classList），实际不丢
import { Dynamic, type ValidComponent } from "@solidjs/web";
import { useSelectTrigger } from "./useSelectTrigger";
import type { SelectTriggerProps } from "./SelectTrigger.types";
import { clsx, createRefEffect, mergeRefs } from "~/utils";
import { Button } from "~/components/button";
import { ChevronDown } from "@lucide/solid";

export const SelectTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: SelectTriggerProps<T>,
) => {
  const { ctx, isDisabled, attachListeners } = useSelectTrigger(() => props);
  const attachRef = createRefEffect(attachListeners);

  return (
    <Dynamic
      {...props}
      disabled={isDisabled()}
      icon={<ChevronDown />}
      iconPosition="right"
      component={(props.component as ValidComponent) ?? Button<"button">}
      variant={props.variant ?? "outline"}
      ref={mergeRefs(ctx.setReference, props.ref, attachRef)}
      id={props.id ?? ctx.triggerId}
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={
        ctx.open() === undefined ? undefined : ctx.open() ? "true" : "false"
      }
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
      data-disabled={isDisabled() ? "" : undefined}
      class={clsx("justify-between", props.class)}
    />
  );
};
