import { useSelectContext } from "../Select/Select.context";
import type { SelectTriggerProps } from "./SelectTrigger.types";
import type { ValidComponent } from "@solidjs/web";
import { callEventHandler } from "~/utils";

export interface UseSelectTriggerResult {
  ctx: ReturnType<typeof useSelectContext>;
  isDisabled: () => boolean;
  /** 内部 click 行为；由组件在用户 onClick 之后调用。 */
  handleClick: () => void;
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

  const openAndHighlightSelected = () => {
    ctx.setActiveValue(
      ctx.value() ?? ctx.items.find((it) => !it.disabled)?.value,
    );
    ctx.setOpen(true);
  };

  const handleClick = () => {
    if (isDisabled()) return;
    if (ctx.open()) ctx.setOpen(false);
    else openAndHighlightSelected();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (isDisabled()) return;

    if (!ctx.open()) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openAndHighlightSelected();
      }
      return;
    }

    if (event.key === "Escape") {
      event.stopPropagation();
      ctx.close();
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
