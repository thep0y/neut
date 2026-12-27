import { createRequiredContext } from "~/utils/context";

interface ProgressContextValue {
  value: () => number;
  registerLabel: (id: string) => () => void;
}

export const { Context: ProgressContext, use: useProgressContextBase } =
  createRequiredContext<ProgressContextValue>("Progress");

export const useProgressContext = (component = "Progress") =>
  useProgressContextBase(component);
