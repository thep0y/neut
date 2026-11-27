import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { useSelectTrigger } from "./useSelectTrigger";
import type { SelectTriggerProps } from "./SelectTrigger.types";
import {
  clsx,
  createRefEffect,
  mergeRefs,
  dataBoolean,
  forwardRef,
} from "~/utils";
import { Button } from "~/components/button";
import { ChevronDown } from "@lucide/solid";

export const SelectTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: SelectTriggerProps<T>,
) => {
  const { ctx, isDisabled, attachListeners } = useSelectTrigger(() => props);
  const attachRef = createRefEffect(attachListeners);
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );

  return (
    <Component
      {...omit(props, "component")}
      disabled={isDisabled()}
      icon={<ChevronDown />}
      iconPosition="right"
      variant={props.variant ?? "outline"}
      ref={mergeRefs(
        ctx.setReference,
        forwardRef(() => props.ref),
        attachRef,
      )}
      id={props.id ?? ctx.triggerId}
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
      data-disabled={isDisabled() ? "" : undefined}
      class={clsx("justify-between", props.class)}
    />
  );
};
