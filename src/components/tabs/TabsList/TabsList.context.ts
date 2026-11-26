import { createContext, useContext } from "solid-js";

interface TabsListContextValue {
  /** 聚焦是否激活 tab(base-ui 语义,默认 false:聚焦只高亮,点击才激活) */
  activateOnFocus: boolean;
}

export const TabsListContext = createContext<TabsListContextValue | null>(null);

export const useTabsListContext = () => {
  const context = useContext(TabsListContext);
  if (!context) throw new Error("useTabsListContext 必须用在 <TabsList> 内部");
  return context;
};
