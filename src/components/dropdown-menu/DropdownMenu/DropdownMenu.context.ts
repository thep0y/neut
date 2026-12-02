import { createRequiredContext } from "~/utils/context";
import type { DropdownMenuContextValue } from "./DropdownMenu.types";

const { Context: DropdownMenuContext, use: useDropdownMenuContext } =
  createRequiredContext<DropdownMenuContextValue>("DropdownMenu");

export { DropdownMenuContext, useDropdownMenuContext };
