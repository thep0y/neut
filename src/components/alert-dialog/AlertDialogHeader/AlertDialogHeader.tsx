import { omit } from "solid-js";
import type { AlertDialogHeaderProps } from "./AlertDialogHeader.types";
import { cn } from "~/utils";
import classes from "./AlertDialogHeader.styles";

export const AlertDialogHeader = (props: AlertDialogHeaderProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="alert-dialog-header"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
