import type { AlertDialogActionProps } from "./AlertDialogAction.types";
import { Button } from "~/components/button";
import { useDialogContext } from "~/components/dialog";
import { callEventHandler } from "~/utils";

export const AlertDialogAction = (props: AlertDialogActionProps) => {
  const { setOpen } = useDialogContext();

  return (
    <Button
      {...props}
      data-slot="alert-dialog-action"
      onClick={(event) => {
        // 用 callEventHandler 而不是 props.onClick?.(event)：Solid 的 bound
        // handler 是 [fn, data] 数组，直接调用会静默不执行。
        callEventHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        setOpen(false, "close-press", event);
      }}
    />
  );
};
