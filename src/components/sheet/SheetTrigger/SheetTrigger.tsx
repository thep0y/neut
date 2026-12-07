import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { useDialogTrigger } from "~/components/dialog";
import { callEventHandler, dataBoolean, forwardRef, mergeRefs } from "~/utils";
import type { SheetTriggerProps } from "../sheet.types";

/**
 * 复用 Dialog 的 trigger 逻辑(多态、disabled、aria-haspopup/expanded/state),
 * 用户 onClick 可 preventDefault，只替换 `data-slot`。
 */
export const SheetTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: SheetTriggerProps<T>,
) => {
  const { open, isDisabled, handleClick } = useDialogTrigger(() => props);
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );
  const rest = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "onClick",
  );

  return (
    <Component
      {...rest}
      ref={mergeRefs(forwardRef(() => props.ref))}
      onClick={(event: MouseEvent) => {
        callEventHandler(props.onClick, event);
        if (!event.defaultPrevented) handleClick();
      }}
      disabled={isDisabled()}
      data-slot="sheet-trigger"
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(open())}
      data-state={open() ? "open" : "closed"}
    />
  );
};
