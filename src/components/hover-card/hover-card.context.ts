import { createRequiredContext } from "~/utils/context";
import type { HoverCardContextValue } from "./hover-card.types";

const { Context: HoverCardContext, use: useHoverCardContext } =
  createRequiredContext<HoverCardContextValue>("HoverCard");

export { HoverCardContext, useHoverCardContext };
