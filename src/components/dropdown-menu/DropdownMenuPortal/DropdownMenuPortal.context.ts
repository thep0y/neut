import { createContext, useContext } from "solid-js";

/** Content 从 Portal 继承的目标容器；未包 Portal 时为 null（body）。 */
export const DropdownMenuPortalContext = createContext<HTMLElement | null>(
  null,
);

export function useDropdownMenuPortal(): HTMLElement | undefined {
  return useContext(DropdownMenuPortalContext) ?? undefined;
}
