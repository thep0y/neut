import { Dynamic, type ValidComponent } from "@solidjs/web";

import { useDialogTrigger } from "./useDialogTrigger";
import type { DialogTriggerProps } from "./DialogTrigger.types";

import { Button } from "~/components/button";
import { createRefEffect, mergeRefs } from "~/utils";

export const DialogTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: DialogTriggerProps<T>,
) => {
  const { open, isDisabled, attachListeners } = useDialogTrigger(() => props);
  const attachRef = createRefEffect(attachListeners);

  return (
    <Dynamic
      {...props}
      component={(props.component as ValidComponent) ?? Button<"button">}
      ref={mergeRefs(props.ref, attachRef)}
      disabled={isDisabled()}
      data-slot="dialog-trigger"
      aria-haspopup="dialog"
      aria-expanded={
        open() === undefined ? undefined : open() ? "true" : "false"
      }
      data-state={open() ? "open" : "closed"}
    />
  );
};
