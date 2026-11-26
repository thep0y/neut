import { createTrackedEffect, createMemo, createSignal, omit } from "solid-js";
import { useEscapeLayer, useScrollLock } from "~/hooks";
import { createChangeEventDetails } from "~/utils";
import type { DialogChangeEventReason, DialogProps } from "./Dialog.types";
import { DialogContext } from "./Dialog.context";

export const Dialog = (props: DialogProps) => {
  const others = createMemo(() => ({
    ...omit(
      props,
      "open",
      "defaultOpen",
      "onOpenChange",
      "lockScroll",
      "dismissOnEscape",
      "children",
    ),
  }));

  const initialOpen = props.open ?? props.defaultOpen ?? false;

  // 实际显示或卸载信号
  const [show, setShow] = createSignal(initialOpen);
  // 内部动画控制信号（非受控模式）
  const [internalOpen, setInternalOpen] = createSignal(
    props.defaultOpen ?? false,
  );
  // 实际动画控制状态：优先取受控 open，否则取内部状态
  const open = createMemo(() =>
    props.open === undefined ? internalOpen() : props.open,
  );
  const lockScroll = createMemo(() => props.lockScroll ?? true);

  // 打开期间默认锁定页面滚动：锁住文档滚动并拦截浮层之外的滚轮/触摸，
  // 内容区自身仍可滚动。传 lockScroll={false} 可关闭该行为。
  useScrollLock(() => open() && lockScroll(), {
    allowedSelector: "[data-dialog-surface]",
  });

  const setOpen = (
    next: boolean,
    reason: DialogChangeEventReason = "none",
    event?: Event,
  ) => {
    const details = createChangeEventDetails(reason, event);
    // 先回调再落状态：调用方可以在 details.cancel() 里否决本次变更。
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (props.open === undefined) setInternalOpen(next);
  };

  // 打开期间按 Escape 关闭；共享层栈保证只关最上层
  useEscapeLayer({
    enabled: () => open() && props.dismissOnEscape !== false,
    onEscape: (event) => setOpen(false, "escape-key", event),
  });

  // 打开时立刻挂载；关闭时保留挂载直到动画结束，由 Content/Overlay 的
  // onAnimationEnd 负责卸载，保证退场动画能完整播放。
  createTrackedEffect(() => {
    if (open()) {
      setShow(true);
    }
  });

  return (
    <DialogContext
      value={{
        show,
        setShow,
        open,
        setOpen,
      }}
    >
      <div data-slot="dialog" {...others()}>
        {props.children}
      </div>
    </DialogContext>
  );
};
