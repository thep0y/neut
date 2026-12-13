import { createEffect, untrack } from "solid-js";
import { useSelectContext } from "../Select/Select.context";
import type { SelectTriggerProps } from "./SelectTrigger.types";
import type { ValidComponent } from "@solidjs/web";
import { callEventHandler } from "~/utils";

export interface UseSelectTriggerResult {
  ctx: ReturnType<typeof useSelectContext>;
  isDisabled: () => boolean;
  /** 内部 click 行为；由组件在用户 onClick 之后调用。 */
  handleClick: (event?: Event) => void;
  /** 内部 keydown 行为；由组件在用户 onKeyDown 之后调用。 */
  handleKeyDown: (event: KeyboardEvent) => void;
  /** keydown 用元素级监听，保证非冒泡事件也能打开（原生 button 的 Enter/Space 场景）。 */
  attachKeyDown: (el: Element) => () => void;
}

export function useSelectTrigger<T extends ValidComponent>(
  props: () => SelectTriggerProps<T>,
): UseSelectTriggerResult {
  const ctx = useSelectContext("SelectTrigger");

  const isDisabled = () => ctx.disabled() || !!props().disabled;

  let openedByTrigger = false;
  const openAndHighlightSelected = (event?: Event) => {
    // 内容树在首次打开时才挂载，这里还读不到 option；先记下意图，
    // 等 items 注册完的 effect 再补初始高亮。
    openedByTrigger = true;
    ctx.setOpen(true, "trigger-press", event);
  };

  createEffect(
    () => ({
      open: ctx.open(),
      value: ctx.value(),
      items: ctx.items.map((item) => ({
        value: item.value,
        disabled: item.disabled,
      })),
    }),
    ({ open, value, items }) => {
      if (!open) {
        openedByTrigger = false;
        return;
      }
      if (!openedByTrigger || items.length === 0) return;
      openedByTrigger = false;
      // activeValue 是本 effect 的写入目标，不能在 compute 里读，否则会形成
      // “effect 写自己的输入 → 再跑一次”的反馈；这里只读一次当前位置。
      const active = untrack(() => ctx.activeValue());
      if (active !== undefined && items.some((it) => it.value === active))
        return;
      ctx.setActiveValue(value ?? items.find((it) => !it.disabled)?.value);
    },
  );

  const handleClick = (event?: Event) => {
    if (isDisabled()) return;
    if (ctx.open()) ctx.setOpen(false, "trigger-press", event);
    else openAndHighlightSelected(event);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (isDisabled()) return;

    if (!ctx.open()) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openAndHighlightSelected(event);
      }
      return;
    }

    if (event.key === "Escape") {
      event.stopPropagation();
      ctx.close("escape-key", event);
    }
  };

  const attachKeyDown = (el: Element) => {
    const listener = (event: Event) => {
      const keyboardEvent = event as KeyboardEvent;
      callEventHandler(props().onKeyDown, keyboardEvent);
      if (!keyboardEvent.defaultPrevented) handleKeyDown(keyboardEvent);
    };
    el.addEventListener("keydown", listener);
    return () => el.removeEventListener("keydown", listener);
  };

  return { ctx, isDisabled, handleClick, handleKeyDown, attachKeyDown };
}
