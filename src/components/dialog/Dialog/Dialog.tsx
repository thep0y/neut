import { createMemo, createSignal, omit, untrack } from "solid-js";
import { useEscapeLayer, usePresence, useScrollLock } from "~/hooks";
import { createChangeEventDetails } from "~/utils";
import type { DialogChangeEventReason, DialogProps } from "./Dialog.types";
import { DialogContext } from "./Dialog.context";

export const Dialog = (props: DialogProps) => {
  const others = omit(
    props,
    "open",
    "defaultOpen",
    "onOpenChange",
    "lockScroll",
    "dismissOnEscape",
    "children",
  );

  // 内部动画控制信号（非受控模式）。defaultOpen 只是初始种子：用 untrack
  // 做一次性快照，用户操作后父组件再改 default 不应覆盖本地状态。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  // 实际动画控制状态：优先取受控 open，否则取内部状态
  const open = createMemo(() =>
    props.open === undefined ? internalOpen() : props.open,
  );
  // 退场动画由共享 usePresence 统一处理：animationend 或 300ms 兜底后 show
  // 才变 false，Portal 内容此时才卸载。
  const [surface, setSurface] = createSignal<HTMLElement>();
  const [externalOverlayCount, setExternalOverlayCount] = createSignal(0);
  const registerExternalOverlay = () => {
    setExternalOverlayCount((count) => count + 1);
    return () => setExternalOverlayCount((count) => count - 1);
  };
  const show = usePresence({
    visible: open,
    element: surface,
    skipWhenNoAnimation: false,
  });
  const lockScroll = createMemo(() => props.lockScroll ?? true);

  // 打开期间默认锁定页面滚动：锁住文档滚动并拦截浮层之外的滚轮/触摸，
  // 内容区自身仍可滚动。传 lockScroll={false} 可关闭该行为。
  // 锁到 `show` 变 false（退场动画结束）为止：若关闭一开始就解锁，正文滚动条
  // 会在遮罩还在退场时立刻出现，页面横向位移，看起来像"关闭时闪一下"。
  useScrollLock(() => show() && lockScroll(), {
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

  return (
    <DialogContext
      value={{
        show,
        setSurface,
        open,
        setOpen,
        hasExternalOverlay: () => externalOverlayCount() > 0,
        registerExternalOverlay,
      }}
    >
      <div data-slot="dialog" {...others}>
        {props.children}
      </div>
    </DialogContext>
  );
};
