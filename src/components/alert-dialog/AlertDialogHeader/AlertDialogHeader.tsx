import { omit } from "solid-js";
import type { AlertDialogHeaderProps } from "./AlertDialogHeader.types";
import { clsx } from "~/utils";
import classes from "./AlertDialogHeader.styles";

export const AlertDialogHeader = (props: AlertDialogHeaderProps) => {
  const others = omit(props, "class");

  return (
    <div
      data-slot="alert-dialog-header"
      class={[clsx(classes, props.class)]}
      {...others}
    />
  );
};
