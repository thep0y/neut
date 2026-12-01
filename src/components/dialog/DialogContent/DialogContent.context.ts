import type { Setter } from "solid-js";
import { createRequiredContext } from "~/utils/context";

interface DialogContentContextValue {
  setTitleID: Setter<string | undefined>;
  setDescriptionID: Setter<string | undefined>;
}

export const {
  Context: DialogContentContext,
  use: useDialogContentContextBase,
} = createRequiredContext<DialogContentContextValue>("DialogContent");

export const useDialogContentContext = (component = "DialogContent") =>
  useDialogContentContextBase(component);
