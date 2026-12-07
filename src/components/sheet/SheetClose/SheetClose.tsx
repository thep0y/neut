import { Show, omit } from "solid-js";
import { X } from "@lucide/solid";
import { Button } from "~/components/button";
import { callEventHandler } from "~/utils";
import { useDialogContext } from "~/components/dialog";
import type { SheetCloseProps } from "../sheet.types";

/**
 * 关闭 Sheet。复用 Dialog 的 context,默认渲染一个 X 图标按钮;
 * 传 children 时渲染为普通按钮(如 footer 里的 "Cancel")。
 */
export const SheetClose = (props: SheetCloseProps) => {
  const { setOpen } = useDialogContext();

  const variant = () => props.variant ?? "ghost";
  const size = () => props.size ?? "sm";
  const others = omit(props, "onClick");

  const handleClick = (event: MouseEvent) => {
    // 用户处理器先执行；preventDefault 表示调用方自己处理关闭。
    callEventHandler(props.onClick, event);
    if (event.defaultPrevented) return;
    setOpen(false, "close-press", event);
  };

  return (
    <Show
      when={!props.icon && !props.children}
      fallback={
        <Button
          {...others}
          variant={variant()}
          size={size()}
          data-slot="sheet-close"
          onClick={handleClick}
        />
      }
    >
      <Button
        {...others}
        variant={variant()}
        size={size()}
        data-slot="sheet-close"
        icon={<X />}
        aria-label={props["aria-label"] ?? "Close"}
        onClick={handleClick}
      />
    </Show>
  );
};
