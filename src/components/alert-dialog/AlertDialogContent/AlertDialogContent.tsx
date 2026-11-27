import { omit, createMemo, merge } from "solid-js";
import type { AlertDialogContentProps } from "./AlertDialogContent.types";
import { clsx } from "~/utils";
import { DialogSurface } from "~/components/dialog";
import classes from "./AlertDialogContent.styles";

export const AlertDialogContent = (props: AlertDialogContentProps) => {
  const merged = merge({ size: "default" } as const, props);

  const others = createMemo(() => ({
    ...omit(merged, "size", "class", "children"),
  }));

  return (
    <DialogSurface
      {...others()}
      role="alertdialog"
      dismissOnOverlayClick={false}
      data-slot="alert-dialog-content"
      data-size={merged.size}
      class={[clsx(classes, merged.class)]}
    >
      {props.children}
    </DialogSurface>
  );
};
