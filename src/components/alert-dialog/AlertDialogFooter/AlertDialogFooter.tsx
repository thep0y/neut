import { omit } from "solid-js";
import type { AlertDialogFooterProps } from "./AlertDialogFooter.types";
import { cn } from "~/utils";
import classes from "./AlertDialogFooter.styles";

export const AlertDialogFooter = (props: AlertDialogFooterProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="alert-dialog-footer"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
