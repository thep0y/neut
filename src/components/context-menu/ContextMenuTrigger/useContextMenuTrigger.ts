import { useContextMenuContext } from "../ContextMenu/ContextMenu.context";
import { createLongPress } from "./context-menu.long-press";
import {
  LONG_PRESS_DELAY,
  LONG_PRESS_MOVE_TOLERANCE,
  isContextMenuKey,
  isLongPressPointer,
  menuAnchorFromRect,
} from "./context-menu.trigger.utils";

export interface UseContextMenuTriggerResult {
  ctx: ReturnType<typeof useContextMenuContext>;
  /**
   * 把右键 / 长按 / 键盘唤起菜单的原生事件绑定到真正的 DOM 元素上（通过 ref 调用）。
   * 用 addEventListener 而不是 JSX 的 onXxx prop，是为了不占用这些 prop 名——
   * 调用方可以在触发器上自由传自己的 `onClick` / `onContextMenu`，两者互不覆盖。
   * 这与 TooltipTrigger 是同一套约定。
   */
  attachListeners: (el: Element) => () => void;
  openFromContextMenu: (el: Element, event: MouseEvent) => void;
  openFromKeyboard: (el: Element, event: KeyboardEvent) => void;
}

/**
 * ContextMenuTrigger 的事件接线：
 * - contextmenu（右键）：锚定到鼠标坐标；
 * - pointerdown（触摸/手写笔）长按 500ms：锚定到按下坐标（手势本身在
 *   `context-menu.long-press`）；
 * - keydown（Shift+F10 / 菜单键）：锚定到触发器中心，满足键盘可达性。
 *
 * 判定与锚点计算都在 `context-menu.trigger.utils`，本 hook 只做绑定与清理。
 */
export function useContextMenuTrigger(): UseContextMenuTriggerResult {
  const ctx = useContextMenuContext("ContextMenuTrigger");

  const attachListeners = (el: Element) => {
    // 长按到点时要"回到按下时的坐标与事件"，因此在闭包里记住这一次按下
    let press: { x: number; y: number; event: PointerEvent } | undefined;

    const longPress = createLongPress({
      delayMs: LONG_PRESS_DELAY,
      tolerancePx: LONG_PRESS_MOVE_TOLERANCE,
      onTrigger: () => {
        if (!press) return;
        ctx.openAt(press.x, press.y, el, press.event, "trigger-press");
      },
    });

    const onPointerDown = (event: Event) => {
      const e = event as PointerEvent;
      // 鼠标右键由 contextmenu 处理，这里只负责触摸/手写笔长按
      if (!isLongPressPointer(e) || ctx.disabled()) return;
      press = { x: e.clientX, y: e.clientY, event: e };
      longPress.start(e.clientX, e.clientY);
    };

    const onPointerMove = (event: Event) => {
      const e = event as PointerEvent;
      longPress.move(e.clientX, e.clientY);
    };

    const onPointerEnd = () => {
      press = undefined;
      longPress.cancel();
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerEnd);
    el.addEventListener("pointercancel", onPointerEnd);

    return () => {
      longPress.cancel();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerEnd);
      el.removeEventListener("pointercancel", onPointerEnd);
    };
  };

  const openFromContextMenu = (el: Element, event: MouseEvent) => {
    if (ctx.disabled()) return;
    event.preventDefault();
    ctx.openAt(event.clientX, event.clientY, el, event, "trigger-press");
  };

  const openFromKeyboard = (el: Element, event: KeyboardEvent) => {
    if (ctx.disabled() || !isContextMenuKey(event)) return;
    event.preventDefault();
    const anchor = menuAnchorFromRect(el.getBoundingClientRect());
    ctx.openAt(anchor.x, anchor.y, el, event, "trigger-press");
  };

  return { ctx, attachListeners, openFromContextMenu, openFromKeyboard };
}
