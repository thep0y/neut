import { type Accessor, createContext, useContext } from "solid-js";

interface CollapsibleContextValue {
  open: Accessor<boolean>;
  /** 切换开合：受控时只回调，非受控才写内部状态 */
  setOpen: (next: boolean) => void;
  /** trigger 的 aria-controls 与 content 的 id 共用 */
  contentId: string;
  /** 关闭时是否保留内容 DOM */
  keepMounted: Accessor<boolean>;
}

export const CollapsibleContext = createContext<CollapsibleContextValue | null>(
  null,
);

export const useCollapsibleContext = () => {
  const ctx = useContext(CollapsibleContext);
  if (!ctx) {
    throw new Error("useCollapsibleContext 必须用在 <Collapsible> 内部");
  }
  return ctx;
};
