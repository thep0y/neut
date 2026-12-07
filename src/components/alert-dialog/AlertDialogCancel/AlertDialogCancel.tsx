import { omit } from "solid-js";
import type { AlertDialogCancelProps } from "./AlertDialogCancel.types";
import { Button } from "~/components/button";
import { useDialogContext } from "~/components/dialog";
import { callEventHandler } from "~/utils";

export const AlertDialogCancel = (props: AlertDialogCancelProps) => {
  const { setOpen } = useDialogContext();

  const others = omit(props, "onClick");

  return (
    <Button
      {...others}
      variant={props.variant ?? "outline"}
      size={props.size ?? "md"}
      data-slot="alert-dialog-cancel"
      onClick={(event) => {
        // 与 AlertDialogAction 一致：先转发调用方回调再关闭，
        // 否则用户的 onClick 会被这一行静默替换掉
        callEventHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        setOpen(false, "close-press", event);
      }}
    />
  );
};
