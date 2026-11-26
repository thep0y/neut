import { omit, createMemo } from "solid-js";
import type { DialogOverlayProps } from "./DialogOverlay.types";
import { clsx, mergeDefaults } from "~/utils";
import { classes } from "./DialogOverlay.styles";
import { useDialogContext } from "../Dialog";

export const DialogOverlay = (props: DialogOverlayProps) => {
  const merged = mergeDefaults({ dismissOnOverlayClick: true } as const, props);

  const others = createMemo(() => ({
    ...omit(merged, "class", "dismissOnOverlayClick", "onClick"),
  }));

  const { open, setOpen } = useDialogContext();

  return (
    <div
      data-slot="dialog-overlay"
      role="presentation"
      aria-hidden="true"
      data-open={open() === undefined ? undefined : open() ? "true" : "false"}
      class={[clsx(classes, merged.class)]}
      onClick={(
        event: MouseEvent & {
          currentTarget: HTMLDivElement;
          target: Element;
        },
      ) => {
        const userOnClick = merged.onClick as
          | ((e: typeof event) => void)
          | undefined;
        userOnClick?.(event);
        if (merged.dismissOnOverlayClick)
          setOpen(false, "overlay-press", event);
      }}
      {...others()}
    />
  );
};
