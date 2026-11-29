import {
  createEffect,
  createMemo,
  createSignal,
  omit,
  untrack,
} from "solid-js";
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

  // 初始状态只取一次快照：组件 body 顶层的响应式读取在 Solid 2 里不会被追踪，
  // 用 untrack 明确表达"这是一次性初始值"而不是漏掉的依赖。
  const initialDefaultOpen = untrack(() => props.defaultOpen ?? false);
  const initialOpen = untrack(() => props.open ?? initialDefaultOpen);

  /**
   * 退出动画是否已经结束（控制"关闭后保留挂载到退场动画结束"）。
   *
   * show 用 memo 派生而不是用 effect 回写信号：open 变化时由 effect 补写 show，
   * 下游会先看到"新 open + 旧 show"（Solid 2 报 EFFECT_RELAY_TEAR）。
   */
  const [animationDone, setAnimationDone] = createSignal(!initialOpen);
  // 内部动画控制信号（非受控模式）
  const [internalOpen, setInternalOpen] = createSignal(initialDefaultOpen);
  // 实际动画控制状态：优先取受控 open，否则取内部状态
  const open = createMemo(() =>
    props.open === undefined ? internalOpen() : props.open,
  );
  const show = createMemo<boolean>((previous) => {
    if (open()) return true;
    return !!previous && !animationDone();
  });
  /** 退场动画结束 / 兜底超时：mounted memo 据此卸载 */
  const setShow = (next: boolean) => setAnimationDone(!next);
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

  // 每次打开都复位"退场已结束"标记，下一次关闭才能保留内容播放退场动画。
  createEffect(
    () => open(),
    (isOpen) => {
      if (isOpen) setAnimationDone(false);
    },
  );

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
