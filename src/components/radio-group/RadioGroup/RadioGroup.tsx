import { Show, createMemo, createSignal, omit, untrack } from "solid-js";
import { cn, createChangeEventDetails, createRefEffect } from "~/utils";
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
  const rest = omit(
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
  );

  // defaultValue 是初始种子：untrack 声明只读一次的一次性快照，
  // 父级后续改 default 不覆盖本地选中项。
  const initialDefaultValue = untrack(() => props.defaultValue);
  const [internalValue, setInternalValue] = createSignal(initialDefaultValue);
  const value = createMemo(() =>
    props.value !== undefined ? props.value : internalValue(),
  );
  const disabled = createMemo(() => !!props.disabled);

  const itemElements = new Map<
    string,
    { element: HTMLElement; disabled: () => boolean }
  >();
  const [registryVersion, setRegistryVersion] = createSignal(0);

  const setValue = (
    next: string,
    event?: Event,
    reason: "item-press" | "keyboard" = "item-press",
  ) => {
    // 已是当前值时保持安静：单选项重复点击不应再次派发变更回调。
    if (value() === next) return;
    const details = createChangeEventDetails(
      reason,
      event,
      event?.currentTarget as Element | undefined,
    );
    props.onValueChange?.(next, details);
    if (details.isCanceled) return;
    if (props.value === undefined) setInternalValue(next);
  };

  const registerItem = (
    itemValue: string,
    element: HTMLElement,
    disabled: () => boolean = () => false,
  ) => {
    itemElements.set(itemValue, { element, disabled });
    setRegistryVersion((version) => version + 1);
    return () => {
      if (itemElements.get(itemValue)?.element === element) {
        itemElements.delete(itemValue);
        setRegistryVersion((version) => version + 1);
      }
    };
  };

  // 组级 roving tabindex：只有选中项（或第一个可用项）是唯一 Tab 停靠点。
  // 每个 item 只读这个 memo，不再各自 querySelectorAll 整个组。
  const tabStop = createMemo(() => {
    registryVersion();
    const enabled = [...itemElements.entries()]
      .filter(([, item]) => !item.disabled())
      .sort(([, a], [, b]) =>
        a.element.compareDocumentPosition(b.element) &
        Node.DOCUMENT_POSITION_FOLLOWING
          ? -1
          : 1,
      );
    if (enabled.length === 0) return undefined;
    const current = value();
    if (
      current !== undefined &&
      enabled.some(([itemValue]) => itemValue === current)
    ) {
      return current;
    }
    return enabled[0]?.[0];
  });

  const focusItem = (itemValue: string) => {
    itemElements.get(itemValue)?.element.focus();
  };

  const ctx: RadioGroupContextValue = {
    value,
    setValue,
    disabled,
    name: props.name,
    registerItem,
    tabStop,
    focusItem,
  };

  const observeRoot = (element: HTMLElement) => {
    const observer = new MutationObserver(() =>
      setRegistryVersion((version) => version + 1),
    );
    observer.observe(element, { childList: true, subtree: true });
    const form = element.closest("form");
    if (!form) return () => observer.disconnect();
    const onReset = () => {
      queueMicrotask(() => {
        if (props.value === undefined) setInternalValue(initialDefaultValue);
      });
    };
    form.addEventListener("reset", onReset);
    return () => {
      observer.disconnect();
      form.removeEventListener("reset", onReset);
    };
  };

  return (
    <div
      ref={createRefEffect(observeRoot)}
      role="radiogroup"
      data-slot="radio-group"
      class={[cn("grid w-full gap-2", props.class)]}
      style={props.style}
      dir={props.dir}
      {...rest}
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
