import { Show, omit, createMemo } from "solid-js";
import { Check } from "@lucide/solid";
import { clsx } from "~/utils";
import { useContextMenuRadioGroup } from "../context-menu.context";
import { useContextMenuEntry } from "../context-menu.entry";
import {
  contextMenuCheckableItemClass,
  contextMenuIndicatorClass,
} from "../context-menu.styles";
import type { ContextMenuRadioItemProps } from "./ContextMenuRadioItem.types";

/**
 * RadioGroup 中的单选项,角色为 `menuitemradio`。
 * 选中状态完全由所属 `<ContextMenuRadioGroup>` 的值决定。
 */
export function ContextMenuRadioItem(props: ContextMenuRadioItemProps) {
  const group = useContextMenuRadioGroup("ContextMenuRadioItem");
  const rest = createMemo(() => ({
    ...omit(
      props,
      "class",
      "children",
      "value",
      "disabled",
      "inset",
      "label",
      "closeOnClick",
      "onClick",
    ),
  }));

  const disabled = () => !!props.disabled || group.disabled();
  const checked = () => group.value() === props.value;

  let element: HTMLDivElement | undefined;

  const entry = useContextMenuEntry({
    component: "ContextMenuRadioItem",
    element: () => element,
    disabled,
    label: () => props.label,
  });

  const handleClick = (e: MouseEvent) => {
    if (disabled()) return;
    props.onClick?.(e);
    if (e.defaultPrevented) return;

    if (!group.setValue(props.value, e)) return;

    if (props.closeOnClick) entry.popup.closeAll("item-press", e);
  };

  return (
    <div
      ref={(el) => {
        element = el;
      }}
      id={entry.id}
      role="menuitemradio"
      tabindex={-1}
      aria-checked={
        checked() === undefined ? undefined : checked() ? "true" : "false"
      }
      data-slot="context-menu-radio-item"
      data-inset={props.inset ? "" : undefined}
      data-checked={checked() ? "" : undefined}
      data-unchecked={checked() ? undefined : ""}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={disabled() ? "" : undefined}
      aria-disabled={disabled() ? "true" : undefined}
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
