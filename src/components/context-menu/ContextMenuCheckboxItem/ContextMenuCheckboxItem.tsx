import { Show, omit } from "solid-js";
import { Check } from "@lucide/solid";
import { callEventHandler, cn, dataBoolean } from "~/utils";
import { useMenuCheckableItem } from "../context-menu.items";
import { composeEventHandlers } from "../context-menu.utils";
import {
  contextMenuCheckableItemClass,
  contextMenuIndicatorClass,
} from "../context-menu.styles";
import type { ContextMenuCheckboxItemProps } from "./ContextMenuCheckboxItem.types";

/**
 * 可勾选的菜单项（toggle），角色为 `menuitemcheckbox`。
 * 与 Base UI 一致：点击后默认**不**关闭菜单，便于连续切换多个选项。
 */
export function ContextMenuCheckboxItem(props: ContextMenuCheckboxItemProps) {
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
    component: "ContextMenuCheckboxItem",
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
      data-slot="context-menu-checkbox-item"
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
      class={cn(contextMenuCheckableItemClass, props.class)}
      {...rest}
    >
      <span class={contextMenuIndicatorClass}>
        <Show when={checked()}>
          <Check />
        </Show>
      </span>
      {props.children}
    </div>
  );
}
