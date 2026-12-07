import { usePopoverContext } from "../Popover/Popover.context";
import type { PopoverTriggerProps } from "./PopoverTrigger.types";
import type { ValidComponent } from "@solidjs/web";

export interface UsePopoverTriggerResult {
  ctx: ReturnType<typeof usePopoverContext>;
  isDisabled: () => boolean;
  /** 内部 click 行为；由组件在用户 onClick 之后调用。 */
  handleClick: (event: MouseEvent) => void;
  /** 内部 keydown 行为；由组件在用户 onKeyDown 之后调用。 */
  handleKeyDown: (event: KeyboardEvent) => void;
}

export function usePopoverTrigger<T extends ValidComponent>(
  props: () => PopoverTriggerProps<T>,
): UsePopoverTriggerResult {
  const ctx = usePopoverContext("PopoverTrigger");

  const isDisabled = () => ctx.disabled() || !!props().disabled;

  const handleClick = (event: MouseEvent) => {
    if (isDisabled()) return;
    ctx.togglePopover("trigger-press", event);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (isDisabled()) return;

    if (!ctx.open()) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        ctx.openPopover("trigger-press", event);
      }
      return;
    }

    if (event.key === "Escape") {
      event.stopPropagation();
      ctx.closePopover("escape-key", event);
    }
  };

  return { ctx, isDisabled, handleClick, handleKeyDown };
}
