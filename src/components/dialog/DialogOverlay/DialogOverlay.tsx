import { Show, omit } from "solid-js";
import type { DialogOverlayProps } from "./DialogOverlay.types";
import { callEventHandler, cn, dataBoolean } from "~/utils";
import { classes } from "./DialogOverlay.styles";
import { useDialogContext } from "../Dialog";

export const DialogOverlay = (props: DialogOverlayProps) => {
  // 显式 undefined 不能被 merge 当成默认值覆盖；用 ?? 归一。
  const dismissOnOverlayClick = () => props.dismissOnOverlayClick ?? true;

  const others = omit(
    props,
    "class",
    "dismissOnOverlayClick",
    "onClick",
    "internal",
  );

  const { show, open, setOpen } = useDialogContext();

  return (
    <Show when={show()}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 点击遮罩关闭是鼠标辅助路径，键盘等价操作由 Escape 与关闭按钮提供 */}
      <div
        data-slot="dialog-overlay"
        data-dialog-overlay-internal={props.internal ? "" : undefined}
        role="presentation"
        aria-hidden="true"
        data-open={dataBoolean(open())}
        class={[cn(classes, props.class)]}
        onClick={(
          event: MouseEvent & {
            currentTarget: HTMLDivElement;
            target: Element;
          },
        ) => {
          callEventHandler(props.onClick, event);
          if (event.defaultPrevented) return;
          if (dismissOnOverlayClick()) setOpen(false, "overlay-press", event);
        }}
        {...others}
      />
    </Show>
  );
};
