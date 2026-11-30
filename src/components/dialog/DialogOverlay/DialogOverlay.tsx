import { omit, createMemo, merge } from "solid-js";
import type { DialogOverlayProps } from "./DialogOverlay.types";
import { clsx, dataBoolean } from "~/utils";
import { classes } from "./DialogOverlay.styles";
import { useDialogContext } from "../Dialog";

export const DialogOverlay = (props: DialogOverlayProps) => {
  const merged = merge({ dismissOnOverlayClick: true } as const, props);

  const others = createMemo(() => ({
    ...omit(merged, "class", "dismissOnOverlayClick", "onClick"),
  }));

  const { open, setOpen } = useDialogContext();

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 点击遮罩关闭是鼠标辅助路径，键盘等价操作由 Escape 与关闭按钮提供
    <div
      data-slot="dialog-overlay"
      role="presentation"
      aria-hidden="true"
      data-open={dataBoolean(open())}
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
