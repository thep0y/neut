import { Show, createMemo, createSignal, omit } from "solid-js";
import { Check } from "@lucide/solid";
import { clsx, dataBoolean } from "~/utils";
import { useContextMenuRadioGroup } from "~/components/context-menu/context-menu.context";
import { useContextMenuEntry } from "~/components/context-menu/context-menu.entry";
import {
  dropdownMenuCheckableItemClass,
  dropdownMenuIndicatorClass,
} from "../dropdown-menu.styles";
import type { DropdownMenuRadioItemProps } from "./DropdownMenuRadioItem.types";

export function DropdownMenuRadioItem(props: DropdownMenuRadioItemProps) {
  const group = useContextMenuRadioGroup("DropdownMenuRadioItem");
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

  const disabled = () => !!props.disabled || group.disabled();
  const checked = () => group.value() === props.value;

  // 用信号保存元素：注册 effect 的 compute 需要响应式元素来源，
  // 纯局部变量在首次 compute 时尚未由 ref 赋值，effect 不会再次运行。
  const [element, setElement] = createSignal<HTMLDivElement>();

  const entry = useContextMenuEntry({
    component: "DropdownMenuRadioItem",
    element,
    disabled,
    label: () => props.label,
  });

  const handleClick = (e: MouseEvent) => {
    if (disabled()) return;
    props.onClick?.(e);
    if (e.defaultPrevented) return;

    if (!group.setValue(props.value, e)) return;

    if (props.closeOnClick) entry.popup.closeAll("item-press", e);
  };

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
