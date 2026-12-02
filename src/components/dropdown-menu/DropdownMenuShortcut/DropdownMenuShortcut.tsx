import { omit } from "solid-js";
import { cn } from "~/utils";
import { dropdownMenuShortcutClass } from "../dropdown-menu.styles";
import type { DropdownMenuShortcutProps } from "./DropdownMenuShortcut.types";

export function DropdownMenuShortcut(props: DropdownMenuShortcutProps) {
  const rest = omit(props, "class", "children");

  return (
    <span
      data-slot="dropdown-menu-shortcut"
      class={cn(dropdownMenuShortcutClass, props.class)}
      {...rest}
    >
      {props.children}
    </span>
  );
}
