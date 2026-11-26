import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { dropdownMenuShortcutClass } from "../dropdown-menu.styles";
import type { DropdownMenuShortcutProps } from "./DropdownMenuShortcut.types";

export function DropdownMenuShortcut(props: DropdownMenuShortcutProps) {
  const rest = createMemo(() => ({ ...omit(props, "class", "children") }));

  return (
    <span
      data-slot="dropdown-menu-shortcut"
      class={clsx(dropdownMenuShortcutClass, props.class)}
      {...rest()}
    >
      {props.children}
    </span>
  );
}
