import {
  createUniqueId,
  onCleanup,
  onSettled,
  useContext,
  omit,
  createMemo,
} from "solid-js";
import { clsx } from "~/utils";
import { ContextMenuGroupContext } from "~/components/context-menu/context-menu.context";
import { dropdownMenuLabelClass } from "../dropdown-menu.styles";
import type { DropdownMenuLabelProps } from "./DropdownMenuLabel.types";

export function DropdownMenuLabel(props: DropdownMenuLabelProps) {
  // Label 允许不套 Group；只有存在 Group 时才登记 label id
  const group = useContext(ContextMenuGroupContext);
  const rest = createMemo(() => ({
    ...omit(props, "class", "children", "inset"),
  }));
  const id = `dropdown-menu-label-${createUniqueId()}`;

  onSettled(() => {
    const cleanupFns: (() => void)[] = [];
    group?.setLabelId(id);
    cleanupFns.push(() => group?.setLabelId(undefined));

    return () => {
      for (const cleanup of cleanupFns) cleanup();
    };
  });

  return (
    <div
      id={id}
      data-slot="dropdown-menu-label"
      data-inset={props.inset ? "" : undefined}
      class={clsx(dropdownMenuLabelClass, props.class)}
      {...rest()}
    >
      {props.children}
    </div>
  );
}
