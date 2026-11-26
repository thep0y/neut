import { Show } from "solid-js";
import type { DialogCloseProps } from "./DialogClose.types";
import { Button } from "~/components/button";
import { callEventHandler, clsx, mergeDefaults } from "~/utils";
import { classes } from "./DialogClose.styles";
import { X } from "@lucide/solid";
import { useDialogContext } from "../Dialog";

export const DialogClose = (props: DialogCloseProps) => {
  const { setOpen } = useDialogContext();

  const merged = mergeDefaults(
    {
      variant: "ghost",
      size: "sm",
    } as const,
    props,
  );

  const handleClick = (event: MouseEvent) => {
    setOpen(false, "close-press", event);
    // 透传事件（此前 `merged.onClick?.()` 会让用户回调收到 undefined）
    callEventHandler(merged.onClick, event);
  };

  return (
    <Show
      when={!merged.icon && !merged.children}
      fallback={
        <Button {...merged} data-slot="dialog-close" onClick={handleClick} />
      }
    >
      <Button
        {...merged}
        data-slot="dialog-close"
        class={clsx(classes)}
        onClick={handleClick}
        icon={<X />}
        aria-label="Close Dialog"
      />
    </Show>
  );
};
