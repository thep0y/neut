import { omit } from "solid-js";
import { callEventHandler, cn } from "~/utils";
import { useMenuActionItem } from "../context-menu.items";
import { composeEventHandlers } from "../context-menu.utils";
import { contextMenuItemClass } from "../context-menu.styles";
import type { ContextMenuItemProps } from "./ContextMenuItem.types";

/**
 * 一个可点击的菜单项。点击后默认关闭菜单；在 `onClick` 里调用
 * `event.preventDefault()` 可以阻止关闭（比如需要保持菜单打开的场景）。
 */
export function ContextMenuItem(props: ContextMenuItemProps) {
  const rest = omit(
    props,
    "class",
    "children",
    "inset",
    "variant",
    "disabled",
    "label",
    "closeOnClick",
    "id",
    "onClick",
    "onPointerEnter",
    "onPointerMove",
  );

  const { entry, handleClick, setElement } = useMenuActionItem({
    component: "ContextMenuItem",
    disabled: () => !!props.disabled,
    label: () => props.label,
    shouldClose: () => props.closeOnClick !== false,
    onClick: (event) => callEventHandler(props.onClick, event),
  });

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 菜单项/选项的键盘由外层容器统一处理（焦点留在容器上、用 aria-activedescendant 高亮），条目自身不持有焦点
    <div
      ref={setElement}
      id={entry.id}
      role="menuitem"
      tabindex={-1}
      data-slot="context-menu-item"
      data-inset={props.inset ? "" : undefined}
      data-variant={props.variant ?? "default"}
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
      class={cn(contextMenuItemClass, props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}
