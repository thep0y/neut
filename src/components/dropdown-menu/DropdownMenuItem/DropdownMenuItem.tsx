import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { useContextMenuEntry } from "~/components/context-menu/context-menu.entry";
import { dropdownMenuItemClass } from "../dropdown-menu.styles";
import type { DropdownMenuItemProps } from "./DropdownMenuItem.types";

export function DropdownMenuItem(props: DropdownMenuItemProps) {
  const rest = createMemo(() => ({
    ...omit(
      props,
      "class",
      "children",
      "inset",
      "variant",
      "disabled",
      "label",
      "closeOnClick",
      "onClick",
    ),
  }));

  let element: HTMLDivElement | undefined;

  const entry = useContextMenuEntry({
    component: "DropdownMenuItem",
    element: () => element,
    disabled: () => !!props.disabled,
    label: () => props.label,
  });

  const handleClick = (e: MouseEvent) => {
    if (props.disabled) return;
    props.onClick?.(e);
    if (e.defaultPrevented) return;
    if (props.closeOnClick !== false) entry.popup.closeAll("item-press", e);
  };

  return (
    <div
      ref={(el) => {
        element = el;
      }}
      id={entry.id}
      role="menuitem"
      tabindex={-1}
      data-slot="dropdown-menu-item"
      data-inset={props.inset ? "" : undefined}
      data-variant={props.variant ?? "default"}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={props.disabled ? "" : undefined}
      aria-disabled={props.disabled ? "true" : undefined}
      onClick={handleClick}
      onPointerEnter={() => entry.highlight()}
      onPointerMove={() => entry.highlight()}
      class={clsx(dropdownMenuItemClass, props.class)}
      {...rest()}
    >
      {props.children}
    </div>
  );
}
