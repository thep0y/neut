import { omit, createMemo, merge } from "solid-js";
import type { AlertDialogCancelProps } from "./AlertDialogCancel.types";
import { Button } from "~/components/button";
import { useDialogContext } from "~/components/dialog";
import { callEventHandler } from "~/utils";

export const AlertDialogCancel = (props: AlertDialogCancelProps) => {
  const { setOpen } = useDialogContext();

  const merged = merge({ variant: "outline", size: "md" } as const, props);
  const others = createMemo(() => ({ ...omit(merged, "onClick") }));

  return (
    <Button
      {...others()}
      data-slot="alert-dialog-cancel"
      onClick={(event) => {
        // 与 AlertDialogAction 一致：先转发调用方回调再关闭，
        // 否则用户的 onClick 会被这一行静默替换掉
        callEventHandler(merged.onClick, event);
        setOpen(false, "close-press", event);
      }}
    />
  );
};
