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

/**
 * 内联 chevron：SelectTrigger 是每个 Select 都会 hydrate 的节点，Lucide 的
 * Dynamic 包装在 hydration 时会产生额外 key 认领；内联静态 SVG 与服务端输出
 * 完全同构，避免关闭态 Select 的 hydration key miss。
 */
function ChevronDownIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="size-4"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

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
      icon={<ChevronDownIcon />}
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
