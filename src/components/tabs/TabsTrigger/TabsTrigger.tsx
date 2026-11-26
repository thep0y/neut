import {
  createUniqueId,
  onCleanup,
  onSettled,
  omit,
  createMemo,
} from "solid-js";
import { clsx } from "~/utils";
import { useTabsContext } from "../Tabs/Tabs.context";
import { useTabsListContext } from "../TabsList/TabsList.context";
import { callEventHandler } from "~/utils";
import { tabsTriggerStyles } from "./TabsTrigger.styles";
import type { TabsTriggerProps } from "./TabsTrigger.types";

export const TabsTrigger = (props: TabsTriggerProps) => {
  const others = createMemo(() => ({
    ...omit(props, "value", "class", "disabled", "onClick", "onFocus"),
  }));
  const ctx = useTabsContext();
  const listCtx = useTabsListContext();

  const id = createUniqueId();
  const triggerId = `tabs-trigger-${id}`;

  let elementRef: HTMLButtonElement | undefined;

  const disabled = () => !!props.disabled;
  const selected = () => ctx.isSelected(props.value);

  // roving tabindex 跟随焦点高亮:高亮 tab 持 0;
  // 高亮为空或高亮指向的 trigger 不可用(disabled/卸载)时,
  // 首个可用 tab 持 0 作为键盘起点,避免 tablist 键盘不可达
  const tabindex = () => {
    if (disabled()) return -1;
    const highlighted = ctx.highlightedValue();
    if (highlighted === props.value && ctx.isUsable(props.value)) return 0;
    if (
      (highlighted === undefined || !ctx.isUsable(highlighted)) &&
      ctx.isFirstEnabled(props.value)
    ) {
      return 0;
    }
    return -1;
  };

  onSettled(() => {
    const cleanupFns: (() => void)[] = [];
    ctx.setTriggerId(props.value, triggerId);
    cleanupFns.push(
      ctx.registerTrigger({
        value: props.value,
        disabled,
        element: elementRef!,
      }),
    );

    return () => {
      for (const cleanup of cleanupFns) cleanup();
    };
  });

  return (
    <button
      type="button"
      ref={(el) => {
        elementRef = el;
      }}
      role="tab"
      id={triggerId}
      data-slot="tabs-trigger"
      data-active={selected() ? "" : null}
      data-highlighted={ctx.highlightedValue() === props.value ? "" : null}
      aria-selected={
        selected() === undefined ? undefined : selected() ? "true" : "false"
      }
      aria-controls={ctx.getContentId(props.value)}
      aria-disabled={disabled() ? "true" : undefined}
      tabindex={tabindex()}
      disabled={props.disabled}
      class={[clsx(tabsTriggerStyles, props.class)]}
      {...others()}
      onClick={(e) => {
        // base-ui 语义:激活发生在点击(鼠标抬起/Enter/Space)时,
        // mousedown 触发的 focus 不激活
        if (!disabled()) ctx.setValue(props.value);
        callEventHandler(props.onClick, e);
      }}
      onFocus={(e) => {
        // 聚焦只更新高亮(roving focus);activateOnFocus 时聚焦即激活
        if (!disabled()) {
          ctx.setHighlightedValue(props.value);
          if (listCtx.activateOnFocus) ctx.setValue(props.value);
        }
        callEventHandler(props.onFocus, e);
      }}
    />
  );
};
