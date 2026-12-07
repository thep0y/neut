import { createEffect, createUniqueId, onSettled, omit } from "solid-js";
import { cn, dataBoolean } from "~/utils";
import { useTabsContext } from "../Tabs/Tabs.context";
import { useTabsListContext } from "../TabsList/TabsList.context";
import { callEventHandler } from "~/utils";
import { tabsTriggerStyles } from "./TabsTrigger.styles";
import type { TabsTriggerProps } from "./TabsTrigger.types";

export const TabsTrigger = (props: TabsTriggerProps) => {
  const others = omit(
    props,
    "value",
    "class",
    "disabled",
    "id",
    "onClick",
    "onFocus",
  );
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

  // value 运行时可改：id 注册跟着最新值走，旧值在 cleanup 里注销。
  createEffect(
    () => props.value,
    (value) => {
      ctx.setTriggerId(value, triggerId);
      return () => ctx.setTriggerId(value, undefined);
    },
  );

  onSettled(() =>
    ctx.registerTrigger({
      value: () => props.value,
      disabled,
      element: elementRef!,
    }),
  );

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
      aria-selected={dataBoolean(selected())}
      aria-controls={ctx.getContentId(props.value)}
      aria-disabled={disabled() ? "true" : undefined}
      tabindex={tabindex()}
      disabled={props.disabled}
      class={[cn(tabsTriggerStyles, props.class)]}
      {...others}
      onClick={(e) => {
        // 用户回调优先，preventDefault 表示调用方自行处理本次激活。
        callEventHandler(props.onClick, e);
        if (e.defaultPrevented || disabled()) return;
        // base-ui 语义:激活发生在点击(鼠标抬起/Enter/Space)时,
        // mousedown 触发的 focus 不激活
        ctx.setValue(props.value);
      }}
      onFocus={(e) => {
        callEventHandler(props.onFocus, e);
        if (e.defaultPrevented || disabled()) return;
        // 聚焦只更新高亮(roving focus);activateOnFocus 时聚焦即激活
        ctx.setHighlightedValue(props.value);
        if (listCtx.activateOnFocus) ctx.setValue(props.value);
      }}
    />
  );
};
