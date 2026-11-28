import { type Accessor, createContext, useContext } from "solid-js";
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

export const DialogContext = createContext<DialogContextValue | null>(null);

export const useDialogContext = () => {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error("useDialogContext 必须用在 <Dialog> 内部");
  }
  return context;
};
