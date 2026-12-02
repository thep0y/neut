import { createRequiredContext } from "~/utils/context";

interface TabsListContextValue {
  /** 聚焦是否激活 tab(base-ui 语义,默认 false:聚焦只高亮,点击才激活) */
  activateOnFocus: boolean;
}

export const { Context: TabsListContext, use: useTabsListContextBase } =
  createRequiredContext<TabsListContextValue>("TabsList");

export const useTabsListContext = (component = "TabsList") =>
  useTabsListContextBase(component);
