import { createContext, useContext } from "solid-js";

/** Content 从 ContextMenuPortal 继承的目标挂载容器；未包 Portal 时为 null。 */
export const ContextMenuPortalContext = createContext<
  Element | ShadowRoot | null
>(null);

export function useContextMenuPortal(): Element | ShadowRoot | undefined {
  return useContext(ContextMenuPortalContext) ?? undefined;
}
