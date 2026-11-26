import { createSignal, Show, omit, createMemo } from "solid-js";
import { Check } from "@lucide/solid";
import { clsx } from "~/utils";
import { useContextMenuEntry } from "~/components/context-menu/context-menu.entry";
import { createChangeEventDetails } from "~/components/context-menu/context-menu.utils";
import {
  dropdownMenuCheckableItemClass,
  dropdownMenuIndicatorClass,
} from "../dropdown-menu.styles";
import type { DropdownMenuCheckboxItemProps } from "./DropdownMenuCheckboxItem.types";

export function DropdownMenuCheckboxItem(props: DropdownMenuCheckboxItemProps) {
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

  const [internalChecked, setInternalChecked] = createSignal(
    props.defaultChecked ?? false,
  );
  const checked = () =>
    props.checked !== undefined ? props.checked : internalChecked();

  let element: HTMLDivElement | undefined;

  const entry = useContextMenuEntry({
    component: "DropdownMenuCheckboxItem",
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
      aria-checked={
        checked() === undefined ? undefined : checked() ? "true" : "false"
      }
      data-slot="dropdown-menu-checkbox-item"
      data-inset={props.inset ? "" : undefined}
      data-checked={checked() ? "" : undefined}
      data-unchecked={checked() ? undefined : ""}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={props.disabled ? "" : undefined}
      aria-disabled={props.disabled ? "true" : undefined}
      onClick={handleClick}
      onPointerEnter={() => entry.highlight()}
      onPointerMove={() => entry.highlight()}
      class={clsx(dropdownMenuCheckableItemClass, props.class)}
      {...rest()}
    >
      <span class={dropdownMenuIndicatorClass}>
        <Show when={checked()}>
          <Check />
        </Show>
      </span>
      {props.children}
    </div>
  );
}
