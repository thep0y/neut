import { Show, omit, createMemo } from "solid-js";
import { Check } from "@lucide/solid";
import { clsx } from "~/utils";
import { useContextMenuRadioGroup } from "~/components/context-menu/context-menu.context";
import { useContextMenuEntry } from "~/components/context-menu/context-menu.entry";
import {
  dropdownMenuCheckableItemClass,
  dropdownMenuIndicatorClass,
} from "../dropdown-menu.styles";
import type { DropdownMenuRadioItemProps } from "./DropdownMenuRadioItem.types";

export function DropdownMenuRadioItem(props: DropdownMenuRadioItemProps) {
  const group = useContextMenuRadioGroup("DropdownMenuRadioItem");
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
    component: "DropdownMenuRadioItem",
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
      data-slot="dropdown-menu-radio-item"
      data-inset={props.inset ? "" : undefined}
      data-checked={checked() ? "" : undefined}
      data-unchecked={checked() ? undefined : ""}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={disabled() ? "" : undefined}
      aria-disabled={disabled() ? "true" : undefined}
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
