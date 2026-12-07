import { omit } from "solid-js";
import type { AlertDialogContentProps } from "./AlertDialogContent.types";
import { cn } from "~/utils";
import { DialogSurface } from "~/components/dialog";
import classes from "./AlertDialogContent.styles";

export const AlertDialogContent = (props: AlertDialogContentProps) => {
  const size = () => props.size ?? "default";

  const others = omit(props, "size", "class", "children");

  return (
    <DialogSurface
      {...others}
      role="alertdialog"
      dismissOnOverlayClick={false}
      data-slot="alert-dialog-content"
      data-size={size()}
      class={[cn(classes, props.class)]}
    >
      {props.children}
    </DialogSurface>
  );
};
