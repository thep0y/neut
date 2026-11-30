import { Show, createMemo, omit } from "solid-js";
import { Check } from "@lucide/solid";
import { clsx, dataBoolean } from "~/utils";
import { useMenuRadioItem } from "~/components/context-menu/context-menu.items";
import {
  dropdownMenuCheckableItemClass,
  dropdownMenuIndicatorClass,
} from "../dropdown-menu.styles";
import type { DropdownMenuRadioItemProps } from "./DropdownMenuRadioItem.types";

export function DropdownMenuRadioItem(props: DropdownMenuRadioItemProps) {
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

  const { entry, checked, disabled, handleClick, setElement } =
    useMenuRadioItem({
      component: "DropdownMenuRadioItem",
      value: props.value,
      disabled: () => !!props.disabled,
      label: () => props.label,
      shouldClose: () => !!props.closeOnClick,
      onClick: (event) => props.onClick?.(event),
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
