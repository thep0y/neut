import { Dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { useDialogTrigger } from "~/components/dialog";
import { createRefEffect, mergeRefs } from "~/utils";
import type { SheetTriggerProps } from "../sheet.types";

/**
 * 复用 Dialog 的 trigger 逻辑(多态、disabled、aria-haspopup/expanded/state),
 * 只替换 `data-slot`。
 */
export const SheetTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: SheetTriggerProps<T>,
) => {
  const { open, isDisabled, attachListeners } = useDialogTrigger(() => props);
  const attachRef = createRefEffect(attachListeners);

  return (
    <Dynamic
      {...props}
      component={(props.component as ValidComponent) ?? Button<"button">}
      ref={mergeRefs(props.ref, attachRef)}
      disabled={isDisabled()}
      data-slot="sheet-trigger"
      aria-haspopup="dialog"
      aria-expanded={
        open() === undefined ? undefined : open() ? "true" : "false"
      }
      data-state={open() ? "open" : "closed"}
    />
  );
};
