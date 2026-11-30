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
      // role=combobox 的可访问名称不能来自内容：有 SelectValue 时用
      // aria-labelledby 指向它；没有 SelectValue 时退回 aria-label。
      aria-label={
        props["aria-label"] ?? (ctx.valueMounted() ? undefined : "Select")
      }
      aria-labelledby={
        props["aria-labelledby"] ??
        (ctx.valueMounted() ? ctx.valueId : undefined)
      }
      aria-haspopup="listbox"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
      data-disabled={isDisabled() ? "" : undefined}
      class={clsx("justify-between", props.class)}
    />
  );
};
