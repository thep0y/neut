import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { useSelectTrigger } from "./useSelectTrigger";
import type { SelectTriggerProps } from "./SelectTrigger.types";
import {
  callEventHandler,
  cn,
  createRefEffect,
  dataBoolean,
  forwardRef,
  mergeRefs,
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
  const { ctx, isDisabled, handleClick, attachKeyDown } = useSelectTrigger(
    () => props,
  );
  const attachRef = createRefEffect(attachKeyDown);
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );
  const rest = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "onClick",
    "onKeyDown",
  );
  const ariaLabel = () =>
    props["aria-label"] ??
    (props["aria-labelledby"] === undefined && !ctx.valueMounted()
      ? "Select"
      : undefined);
  const ariaLabelledBy = () =>
    props["aria-labelledby"] ??
    (props["aria-label"] === undefined && ctx.valueMounted()
      ? ctx.valueId
      : undefined);

  return (
    <Component
      {...rest}
      onClick={(event: MouseEvent) => {
        callEventHandler(props.onClick, event);
        if (!event.defaultPrevented) handleClick(event);
      }}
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
      data-slot="select-trigger"
      role="combobox"
      // role=combobox 的可访问名称不能来自内容：有 SelectValue 时用
      // aria-labelledby 指向它；没有 SelectValue 时退回 aria-label。
      aria-label={ariaLabel()}
      aria-labelledby={ariaLabelledBy()}
      aria-haspopup="listbox"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      aria-activedescendant={
        ctx.open() && ctx.activeValue() !== undefined
          ? ctx.optionId(ctx.activeValue()!)
          : undefined
      }
      data-state={ctx.open() ? "open" : "closed"}
      data-disabled={isDisabled() ? "" : undefined}
      class={cn("justify-between", props.class)}
    />
  );
};
