import { createContext, useContext } from "solid-js";
import type { TooltipProviderContextValue } from "./TooltipProvider.types";

export const TooltipProviderContext =
  createContext<TooltipProviderContextValue | null>(null);

export function useTooltipProviderContext(): TooltipProviderContextValue | null {
  return useContext(TooltipProviderContext);
}
