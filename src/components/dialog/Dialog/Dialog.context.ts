import type { Accessor } from "solid-js";
import { createRequiredContext } from "~/utils/context";
import type { DialogChangeEventReason } from "./Dialog.types";

interface DialogContextValue {
  show: Accessor<boolean>;
  /** 标记退场动画结束（传 false 时卸载；true 仅复位，正常不会用到） */
  setShow: (show: boolean) => void;
  open: Accessor<boolean>;
  /** 打开/关闭 Dialog；内部会同时处理受控与非受控模式 */
  setOpen: (
    open: boolean,
    reason?: DialogChangeEventReason,
    event?: Event,
  ) => void;
}

export const { Context: DialogContext, use: useDialogContextBase } =
  createRequiredContext<DialogContextValue>("Dialog");

export const useDialogContext = (component = "Dialog") =>
  useDialogContextBase(component);
