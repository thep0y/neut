import { Show, omit } from "solid-js";
import { Check } from "@lucide/solid";
import { callEventHandler, cn, dataBoolean } from "~/utils";
import { useMenuCheckableItem } from "~/components/context-menu/context-menu.items";
import { composeEventHandlers } from "~/components/context-menu/context-menu.utils";
import {
  dropdownMenuCheckableItemClass,
  dropdownMenuIndicatorClass,
} from "../dropdown-menu.styles";
import type { DropdownMenuCheckboxItemProps } from "./DropdownMenuCheckboxItem.types";

export function DropdownMenuCheckboxItem(props: DropdownMenuCheckboxItemProps) {
  const rest = omit(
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
    "id",
    "onClick",
    "onPointerEnter",
    "onPointerMove",
  );

  const { entry, checked, handleClick, setElement } = useMenuCheckableItem({
    component: "DropdownMenuCheckboxItem",
    checked: () => props.checked,
    defaultChecked: () => props.defaultChecked ?? false,
    onCheckedChange: (next, details) => props.onCheckedChange?.(next, details),
    disabled: () => !!props.disabled,
    label: () => props.label,
    shouldClose: () => !!props.closeOnClick,
    onClick: (event) => callEventHandler(props.onClick, event),
  });

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 菜单项/选项的键盘由外层容器统一处理（焦点留在容器上、用 aria-activedescendant 高亮），条目自身不持有焦点
    <div
      ref={setElement}
      id={entry.id}
      role="menuitemcheckbox"
      tabindex={-1}
      aria-checked={dataBoolean(checked())}
      data-slot="dropdown-menu-checkbox-item"
      data-inset={props.inset ? "" : undefined}
      data-checked={checked() ? "" : undefined}
      data-unchecked={checked() ? undefined : ""}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={props.disabled ? "" : undefined}
      aria-disabled={props.disabled ? "true" : undefined}
      onClick={handleClick}
      onPointerEnter={composeEventHandlers(props.onPointerEnter, () =>
        entry.highlight(),
      )}
      onPointerMove={composeEventHandlers(props.onPointerMove, () =>
        entry.highlight(),
      )}
      class={cn(dropdownMenuCheckableItemClass, props.class)}
      {...rest}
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
