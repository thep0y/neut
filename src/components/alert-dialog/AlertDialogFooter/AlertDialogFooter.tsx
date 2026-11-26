import { omit, createMemo } from "solid-js";
import type { AlertDialogFooterProps } from "./AlertDialogFooter.types";
import { clsx } from "~/utils";
import classes from "./AlertDialogFooter.styles";

export const AlertDialogFooter = (props: AlertDialogFooterProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="alert-dialog-footer"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
