import { createMemo, createSignal, omit, Show, untrack } from "solid-js";
import { clsx, dataBoolean } from "~/utils";
import { Check } from "@lucide/solid";
import { useContextMenuEntry } from "../context-menu.entry";
import {
  contextMenuCheckableItemClass,
  contextMenuIndicatorClass,
} from "../context-menu.styles";
import { createChangeEventDetails } from "../context-menu.utils";
import type { ContextMenuCheckboxItemProps } from "./ContextMenuCheckboxItem.types";

/**
 * 可勾选的菜单项(toggle),角色为 `menuitemcheckbox`。
 * 与 Base UI 一致:点击后默认**不**关闭菜单,便于连续切换多个选项。
 */
export function ContextMenuCheckboxItem(props: ContextMenuCheckboxItemProps) {
  const rest = createMemo(() => ({
    ...omit(
      props,
      "class",
      "children",
      "checked",
      "defaultChecked",
      "onCheckedChange",
      "disabled",
      "inset",
      "label",
      "closeOnClick",
      "onClick",
    ),
  }));

  // 初始快照只取一次：body 顶层读取不会被追踪，用 untrack 明确表达意图。
  const [internalChecked, setInternalChecked] = createSignal(
    untrack(() => props.defaultChecked ?? false),
  );
  const checked = () =>
    props.checked !== undefined ? props.checked : internalChecked();

  let element: HTMLDivElement | undefined;

  const entry = useContextMenuEntry({
    component: "ContextMenuCheckboxItem",
    element: () => element,
    disabled: () => !!props.disabled,
    label: () => props.label,
  });

  const handleClick = (e: MouseEvent) => {
    if (props.disabled) return;
    props.onClick?.(e);
    if (e.defaultPrevented) return;

    const next = !checked();
    const details = createChangeEventDetails("item-press", e, element);
    props.onCheckedChange?.(next, details);
    if (details.isCanceled) return;

    if (props.checked === undefined) setInternalChecked(next);

    if (props.closeOnClick) entry.popup.closeAll("item-press", e);
  };

  return (
    <div
      ref={(el) => {
        element = el;
      }}
      id={entry.id}
      role="menuitemcheckbox"
      tabindex={-1}
      aria-checked={dataBoolean(checked())}
      data-slot="context-menu-checkbox-item"
      data-inset={props.inset ? "" : undefined}
      data-checked={checked() ? "" : undefined}
      data-unchecked={checked() ? undefined : ""}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={props.disabled ? "" : undefined}
      aria-disabled={props.disabled ? "true" : undefined}
      onClick={handleClick}
      onPointerEnter={() => entry.highlight()}
      onPointerMove={() => entry.highlight()}
      class={clsx(contextMenuCheckableItemClass, props.class)}
      {...rest()}
    >
      <span class={contextMenuIndicatorClass}>
        <Show when={checked()}>
          <Check />
        </Show>
      </span>
      {props.children}
    </div>
  );
}
