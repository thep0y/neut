import { createRequiredContext } from "~/utils/context";
import type { TooltipContextValue } from "./Tooltip.types";

const { Context: TooltipContext, use: useTooltipContext } =
  createRequiredContext<TooltipContextValue>("Tooltip");

export { TooltipContext, useTooltipContext };
