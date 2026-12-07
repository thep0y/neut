import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import {
  callEventHandler,
  cn,
  createRefEffect,
  mergeRefs,
  forwardRef,
} from "~/utils";
import { useContextMenuTrigger } from "./useContextMenuTrigger";
import type { ContextMenuTriggerProps } from "./ContextMenuTrigger.types";

/**
 * ContextMenu 的触发区域,默认渲染 `<div>`,支持通过 `component` 多态渲染成
 * 任意标签或组件(与 TooltipTrigger 一致)。通过以下方式打开菜单:
 * - 右键(contextmenu 事件),锚定到鼠标坐标
 * - 触摸/手写笔长按 500ms,锚定到按下坐标
 * - 键盘 Shift+F10 或菜单键,锚定到触发器中心
 *
 * 事件逻辑在 `useContextMenuTrigger` 里用 `addEventListener` 绑定,因此调用方
 * 自己传入的 `onClick` / `onContextMenu` 不会被覆盖。
 */
export const ContextMenuTrigger = <T extends ValidComponent = "div">(
  props: ContextMenuTriggerProps<T>,
) => {
  const { ctx, attachListeners, openFromContextMenu, openFromKeyboard } =
    useContextMenuTrigger();
  const attachRef = createRefEffect(attachListeners);

  // class 必须显式摘出来再传给 Component：
  // `{...props}` 之后再写显式 `class=` 会用 node.className 覆盖掉 props 里的 class。
  const others = omit(
    props as ContextMenuTriggerProps,
    "component",
    "class",
    "ref",
    "tabindex",
    "onContextMenu",
    "onKeyDown",
  );
  const Component = dynamic(
    () =>
      ((props as ContextMenuTriggerProps).component as ValidComponent) ?? "div",
  );

  return (
    <Component
      {...others}
      id={(others as { id?: string }).id ?? ctx.triggerId}
      ref={mergeRefs(
        (el) => ctx.setTrigger(el as HTMLElement),
        forwardRef(() => (props as ContextMenuTriggerProps).ref),
        attachRef,
      )}
      data-slot="context-menu-trigger"
      data-popup-open={ctx.open() ? "" : undefined}
      data-pressed={ctx.open() ? "" : undefined}
      tabindex={(props as ContextMenuTriggerProps).tabindex ?? 0}
      class={[cn("select-none", (props as ContextMenuTriggerProps).class)]}
      onContextMenu={(event: MouseEvent) => {
        callEventHandler(props.onContextMenu, event);
        if (event.defaultPrevented) return;
        openFromContextMenu(event.currentTarget as Element, event);
      }}
      onKeyDown={(event: KeyboardEvent) => {
        callEventHandler(props.onKeyDown, event);
        if (event.defaultPrevented) return;
        openFromKeyboard(event.currentTarget as Element, event);
      }}
    />
  );
};
