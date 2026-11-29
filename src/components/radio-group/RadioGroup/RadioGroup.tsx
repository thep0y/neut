import { Show, createMemo, createSignal, omit } from "solid-js";
import { clsx, createChangeEventDetails } from "~/utils";
import { RadioGroupContext } from "./RadioGroup.context";
import type {
  RadioGroupContextValue,
  RadioGroupProps,
} from "./RadioGroup.types";
import type { JSX } from "@solidjs/web";

/**
 * RadioGroup 根组件：渲染一个 <div role="radiogroup">，并向下提供选中值、
 * 禁用状态和 item 注册方法。选中值支持受控（value）和非受控（defaultValue）。
 *
 * @example
 * ```tsx
 * <RadioGroup defaultValue="comfortable">
 *   <RadioGroupItem value="default" />
 *   <RadioGroupItem value="comfortable" />
 * </RadioGroup>
 * ```
 */
export function RadioGroup(props: RadioGroupProps): JSX.Element {
  const rest = createMemo(() => ({
    ...omit(
      props,
      "value",
      "defaultValue",
      "onValueChange",
      "disabled",
      "name",
      "class",
      "style",
      "dir",
      "children",
    ),
  }));

  const [internalValue, setInternalValue] = createSignal(props.defaultValue);
  const value = createMemo(() =>
    props.value !== undefined ? props.value : internalValue(),
  );
  const disabled = createMemo(() => !!props.disabled);

  const itemElements = new Map<string, HTMLElement>();

  const setValue = (
    next: string,
    event?: Event,
    reason: "item-press" | "keyboard" = "item-press",
  ) => {
    const details = createChangeEventDetails(
      reason,
      event,
      event?.currentTarget as Element | undefined,
    );
    props.onValueChange?.(next, details);
    if (details.isCanceled) return;
    if (props.value === undefined) setInternalValue(next);
  };

  const registerItem = (itemValue: string, element: HTMLElement) => {
    itemElements.set(itemValue, element);
    return () => {
      if (itemElements.get(itemValue) === element) {
        itemElements.delete(itemValue);
      }
    };
  };

  const focusItem = (itemValue: string) => {
    itemElements.get(itemValue)?.focus();
  };

  const ctx: RadioGroupContextValue = {
    value,
    setValue,
    disabled,
    name: props.name,
    registerItem,
    focusItem,
  };

  return (
    <div
      role="radiogroup"
      data-slot="radio-group"
      class={[clsx("grid w-full gap-2", props.class)]}
      style={props.style}
      dir={props.dir}
      {...rest()}
    >
      <RadioGroupContext value={ctx}>{props.children}</RadioGroupContext>
      {/* 用单个隐藏 input 把选中值带进原生表单；radio 的 name 属于组而不是项 */}
      <Show when={props.name !== undefined && value() !== undefined}>
        <input
          type="hidden"
          name={props.name}
          value={value()}
          disabled={disabled()}
        />
      </Show>
    </div>
  );
}
