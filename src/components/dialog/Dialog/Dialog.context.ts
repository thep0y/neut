import type { Accessor } from "solid-js";
import { createRequiredContext } from "~/utils/context";
import type { DialogChangeEventReason } from "./Dialog.types";

interface DialogContextValue {
  show: Accessor<boolean>;
  /** 注册真正承载退场动画的 surface，供 usePresence 等待 animationend */
  setSurface: (el: HTMLElement | undefined) => void;
  open: Accessor<boolean>;
  /** 当前 Dialog 实例内是否手动渲染了非内建遮罩 */
  hasExternalOverlay: Accessor<boolean>;
  /** 手动遮罩挂载时登记，返回注销函数；卸载时递减计数 */
  registerExternalOverlay: () => () => void;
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
