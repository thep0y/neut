import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";

import { useDialogTrigger } from "./useDialogTrigger";
import type { DialogTriggerProps } from "./DialogTrigger.types";

import { Button } from "~/components/button";
import { createRefEffect, mergeRefs, dataBoolean, forwardRef } from "~/utils";

export const DialogTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: DialogTriggerProps<T>,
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
      data-slot="dialog-trigger"
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(open())}
      data-state={open() ? "open" : "closed"}
    />
  );
};
