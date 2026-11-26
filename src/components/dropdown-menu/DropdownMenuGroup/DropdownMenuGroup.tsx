import { createSignal, omit, createMemo } from "solid-js";
import { ContextMenuGroupContext } from "~/components/context-menu/context-menu.context";
import type { ContextMenuGroupContextValue } from "~/components/context-menu/context-menu.types";
import type { DropdownMenuGroupProps } from "./DropdownMenuGroup.types";

export function DropdownMenuGroup(props: DropdownMenuGroupProps) {
  const rest = createMemo(() => ({ ...omit(props, "class", "children") }));

  const [labelId, setLabelId] = createSignal<string>();
  const ctx: ContextMenuGroupContextValue = { labelId, setLabelId };

  return (
    <ContextMenuGroupContext value={ctx}>
      <div
        role="group"
        aria-labelledby={labelId()}
        data-slot="dropdown-menu-group"
        class={props.class}
        {...rest()}
      >
        {props.children}
      </div>
    </ContextMenuGroupContext>
  );
}
