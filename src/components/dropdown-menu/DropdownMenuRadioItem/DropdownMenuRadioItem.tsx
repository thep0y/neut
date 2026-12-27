import { Show, omit } from "solid-js";
import { Check } from "@lucide/solid";
import { callEventHandler, cn, dataBoolean } from "~/utils";
import { useMenuRadioItem } from "~/components/context-menu/context-menu.items";
import { composeEventHandlers } from "~/components/context-menu/context-menu.utils";
import {
  dropdownMenuCheckableItemClass,
  dropdownMenuIndicatorClass,
} from "../dropdown-menu.styles";
import type { DropdownMenuRadioItemProps } from "./DropdownMenuRadioItem.types";

export function DropdownMenuRadioItem(props: DropdownMenuRadioItemProps) {
  const rest = omit(
    props,
    "class",
    "children",
    "value",
    "disabled",
    "inset",
    "label",
    "closeOnClick",
    "id",
    "onClick",
    "onPointerEnter",
    "onPointerMove",
  );

  const { entry, checked, disabled, handleClick, setElement } =
    useMenuRadioItem({
      component: "DropdownMenuRadioItem",
      value: props.value,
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
      role="menuitemradio"
      tabindex={-1}
      aria-checked={dataBoolean(checked())}
      data-slot="dropdown-menu-radio-item"
      data-inset={props.inset ? "" : undefined}
      data-checked={checked() ? "" : undefined}
      data-unchecked={checked() ? undefined : ""}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={disabled() ? "" : undefined}
      aria-disabled={disabled() ? "true" : undefined}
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
