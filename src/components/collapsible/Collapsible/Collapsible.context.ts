import type { Accessor } from "solid-js";
import { createRequiredContext } from "~/utils/context";

interface CollapsibleContextValue {
  open: Accessor<boolean>;
  /** 切换开合：受控时只回调，非受控才写内部状态 */
  setOpen: (next: boolean) => void;
  /** trigger 的 aria-controls 与 content 的 id 共用 */
  contentId: string;
  /** 关闭时是否保留内容 DOM */
  keepMounted: Accessor<boolean>;
}

export const { Context: CollapsibleContext, use: useCollapsibleContextBase } =
  createRequiredContext<CollapsibleContextValue>("Collapsible");

export const useCollapsibleContext = (component = "Collapsible") =>
  useCollapsibleContextBase(component);
