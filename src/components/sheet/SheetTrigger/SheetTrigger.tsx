import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { useDialogTrigger } from "~/components/dialog";
import { createRefEffect, mergeRefs, dataBoolean, forwardRef } from "~/utils";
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
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );

  return (
    <Component
      {...omit(props, "component")}
      ref={mergeRefs(
        forwardRef(() => props.ref),
        attachRef,
      )}
      disabled={isDisabled()}
      data-slot="sheet-trigger"
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(open())}
      data-state={open() ? "open" : "closed"}
    />
  );
};
