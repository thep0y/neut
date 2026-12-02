import { createRequiredContext } from "~/utils/context";
import type { RadioGroupContextValue } from "./RadioGroup.types";

const { Context: RadioGroupContext, use: useRadioGroupContext } =
  createRequiredContext<RadioGroupContextValue>("RadioGroup");

export { RadioGroupContext, useRadioGroupContext };
