import type {} from "solid-js";
import { useDialogContext } from "../Dialog";
import type { DialogTriggerProps } from "./DialogTrigger.types";
import type { ValidComponent } from "@solidjs/web";

export interface UseDialogTriggerResult {
  open: () => boolean;
  isDisabled: () => boolean;
  /** 内部 click 行为；组件已先检查 defaultPrevented。 */
  handleClick: () => void;
}

export function useDialogTrigger<T extends ValidComponent>(
  props: () => DialogTriggerProps<T>,
): UseDialogTriggerResult {
  const { open, setOpen } = useDialogContext();

  const isDisabled = () => !!props().disabled;

  const handleClick = () => {
    if (isDisabled() || open()) return;
    setOpen(true, "trigger-press");
  };

  return { open, isDisabled, handleClick };
}
