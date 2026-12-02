import { createContext, useContext } from "solid-js";
import { createRequiredContext } from "~/utils/context";
import type {
  ContextMenuGroupContextValue,
  ContextMenuPopupContextValue,
  ContextMenuRadioGroupContextValue,
  ContextMenuSubmenuContextValue,
} from "./context-menu.types";

/**
 * 内部运行时 context。与 `ContextMenu/ContextMenu.context.ts`(根状态)分开:
 * 根 context 由公开的 `<ContextMenu>` 提供,这里几个由各个浮层/分组组件提供,
 * 属于实现细节,不对外导出。
 */

const { Context: ContextMenuPopupContext, use: useContextMenuPopup } =
  createRequiredContext<ContextMenuPopupContextValue>("ContextMenuContent");

export { ContextMenuPopupContext, useContextMenuPopup };

const { Context: ContextMenuSubmenuContext, use: useContextMenuSubmenu } =
  createRequiredContext<ContextMenuSubmenuContextValue>("ContextMenuSub");

export { ContextMenuSubmenuContext, useContextMenuSubmenu };

const { Context: ContextMenuRadioGroupContext, use: useContextMenuRadioGroup } =
  createRequiredContext<ContextMenuRadioGroupContextValue>(
    "ContextMenuRadioGroup",
  );

export { ContextMenuRadioGroupContext, useContextMenuRadioGroup };

/**
 * Group 是可选 Context：Label 等子组件在不套 Group 时也会直接读它，
 * 因此保留 null 默认值；需要强制 Provider 的调用方走下面的 hook。
 */
export const ContextMenuGroupContext =
  createContext<ContextMenuGroupContextValue | null>(null);

export function useContextMenuGroup(
  component: string,
): ContextMenuGroupContextValue {
  const ctx = useContext(ContextMenuGroupContext);
  if (!ctx) {
    throw new Error(`<${component}> 必须渲染在 <ContextMenuGroup> 内部`);
  }
  return ctx;
}
