import { createMemo, createSignal, omit } from "solid-js";
import { clsx } from "~/utils";
import { useContextMenuEntry } from "../context-menu.entry";
import { contextMenuItemClass } from "../context-menu.styles";
import type { ContextMenuItemProps } from "./ContextMenuItem.types";

/**
 * 一个可点击的菜单项。点击后默认关闭菜单;在 `onClick` 里调用
 * `event.preventDefault()` 可以阻止关闭(比如需要保持菜单打开的场景)。
 */
export function ContextMenuItem(props: ContextMenuItemProps) {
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

  // 用信号保存元素：注册 effect 的 compute 需要响应式元素来源，
  // 纯局部变量在首次 compute 时尚未由 ref 赋值，effect 不会再次运行。
  const [element, setElement] = createSignal<HTMLDivElement>();

  const entry = useContextMenuEntry({
    component: "ContextMenuItem",
    element,
    disabled: () => !!props.disabled,
    label: () => props.label,
  });

  const handleClick = (e: MouseEvent) => {
    if (props.disabled) return;
    props.onClick?.(e);
    if (e.defaultPrevented) return;
    if (props.closeOnClick !== false) {
      entry.popup.closeAll("item-press", e);
    }
  };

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
      onPointerEnter={() => entry.highlight()}
      onPointerMove={() => entry.highlight()}
      class={clsx(contextMenuItemClass, props.class)}
      {...rest()}
    >
      {props.children}
    </div>
  );
}
