import { createRequiredContext } from "~/utils/context";
import type { SelectContextValue, SelectOptionValue } from "./Select.types";

const { Context: SelectContext, use: useSelectContext } =
  createRequiredContext<SelectContextValue<SelectOptionValue>>("Select");

export { SelectContext, useSelectContext };
