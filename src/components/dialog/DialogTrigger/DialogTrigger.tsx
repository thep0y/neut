import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";

import { useDialogTrigger } from "./useDialogTrigger";
import type { DialogTriggerProps } from "./DialogTrigger.types";

import { Button } from "~/components/button";
import { callEventHandler, dataBoolean, forwardRef, mergeRefs } from "~/utils";

export const DialogTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: DialogTriggerProps<T>,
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
      data-slot="dialog-trigger"
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(open())}
      data-state={open() ? "open" : "closed"}
    />
  );
};
