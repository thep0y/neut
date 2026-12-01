import { createRequiredContext } from "~/utils/context";
import type { ContextMenuContextValue } from "../context-menu.types";

const { Context: ContextMenuContext, use: useContextMenuContext } =
  createRequiredContext<ContextMenuContextValue>("ContextMenu");

export { ContextMenuContext, useContextMenuContext };
