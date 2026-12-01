import { createRequiredContext } from "~/utils/context";
import type { PopoverContextValue } from "./Popover.types";

const { Context: PopoverContext, use: usePopoverContext } =
  createRequiredContext<PopoverContextValue>("Popover");

export { PopoverContext, usePopoverContext };
