import { createMemo, omit } from "solid-js";
import { ChevronRight } from "@lucide/solid";
import { clsx, createRefEffect } from "~/utils";
import { useMenuSubTrigger } from "../context-menu.items";
import { contextMenuSubTriggerClass } from "../context-menu.styles";
import type { ContextMenuSubTriggerProps } from "./ContextMenuSubTrigger.types";

/**
 * 打开子菜单的菜单项。内置一个右向箭头（和 shadcn 一致），
 * 悬停 `delay` 毫秒后打开，点击切换，右方向键由父浮层的键盘处理逻辑打开。
 */
export function ContextMenuSubTrigger(props: ContextMenuSubTriggerProps) {
  const rest = createMemo(() => ({
    ...omit(
      props,
      "class",
      "children",
      "inset",
      "disabled",
      "label",
      "openOnHover",
      "delay",
      "closeDelay",
      "onClick",
    ),
  }));

  const {
    entry,
    disabled,
    submenu,
    handleClick,
    handlePointerEnter,
    handlePointerLeave,
    attachElement,
  } = useMenuSubTrigger({
    component: "ContextMenuSubTrigger",
    disabled: () => !!props.disabled,
    label: () => props.label,
    openOnHover: () => props.openOnHover !== false,
    delay: () => props.delay,
    closeDelay: () => props.closeDelay,
    onClick: (event) => props.onClick?.(event),
  });

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 菜单项/选项的键盘由外层容器统一处理（焦点留在容器上、用 aria-activedescendant 高亮），条目自身不持有焦点
    <div
      ref={createRefEffect(attachElement)}
      id={entry.id}
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={submenu.open() ? "true" : "false"}
      tabindex={-1}
      data-slot="context-menu-sub-trigger"
      data-inset={props.inset ? "" : undefined}
      data-open={submenu.open() ? "" : undefined}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={disabled() ? "" : undefined}
      aria-disabled={disabled() ? "true" : undefined}
      onClick={handleClick}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerMove={() => entry.highlight()}
      class={clsx(contextMenuSubTriggerClass, props.class)}
      {...rest()}
    >
      {props.children}
      <ChevronRight class="ml-auto" />
    </div>
  );
}
