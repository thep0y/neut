import { createMemo, omit } from "solid-js";
import { clsx } from "~/utils";
import { useMenuActionItem } from "~/components/context-menu/context-menu.items";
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

  const { entry, handleClick, setElement } = useMenuActionItem({
    component: "DropdownMenuItem",
    disabled: () => !!props.disabled,
    label: () => props.label,
    shouldClose: () => props.closeOnClick !== false,
    onClick: (event) => props.onClick?.(event),
  });

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 菜单项/选项的键盘由外层容器统一处理（焦点留在容器上、用 aria-activedescendant 高亮），条目自身不持有焦点
    <div
      ref={setElement}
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
