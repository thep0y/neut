import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { useDialogTrigger } from "~/components/dialog";
import { callEventHandler, dataBoolean, forwardRef, mergeRefs } from "~/utils";
import type { AlertDialogTriggerProps } from "./AlertDialogTrigger.types";

/**
 * 复用 Dialog 的 trigger 逻辑（多态、disabled、aria-haspopup/expanded/state、
 * 用户 onClick 可 preventDefault），只把 data-slot 换成 alert 的。
 */
export const AlertDialogTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: AlertDialogTriggerProps<T>,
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
      data-slot="alert-dialog-trigger"
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(open())}
      data-state={open() ? "open" : "closed"}
    />
  );
};
