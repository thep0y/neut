import { omit, createMemo } from "solid-js";
import type { AlertDialogMediaProps } from "./AlertDialogMedia.types";
import { clsx } from "~/utils";
import classes from "./AlertDialogMedia.styles";

export const AlertDialogMedia = (props: AlertDialogMediaProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="alert-dialog-media"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
