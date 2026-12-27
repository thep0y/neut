import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
} from "solid-js";
import { useScrollLock } from "~/hooks";
import { createChangeEventDetails } from "~/utils";
import { PopoverContext } from "./Popover.context";
import type {
  PopoverChangeEventReason,
  PopoverContextValue,
  PopoverProps,
} from "./Popover.types";
import type { JSX } from "@solidjs/web";

/**
 * Popover 根组件：不渲染任何 DOM，只负责状态管理 + 提供 context。
 * 真正的展示交给 <PopoverTrigger>/<PopoverContent>。
 *
 * 这是 shadcn Base UI 版本 Popover 的 SolidJS 移植：Base UI 的 Root 同样不渲染
 * 自己的 HTML 元素，只作为状态容器使用。
 *
 * @example
 * ```tsx
 * <Popover>
 *   <PopoverTrigger>打开</PopoverTrigger>
 *   <PopoverContent>内容</PopoverContent>
 * </Popover>
 * ```
 */
export function Popover(props: PopoverProps): JSX.Element {
  // 默认开关只读一次作为初始值，setter 覆盖成本地状态。
  const [internalOpen, setInternalOpen] = createSignal(
    props.defaultOpen ?? false,
  );
  const open = createMemo(() =>
    props.open !== undefined ? props.open : internalOpen(),
  );
  const disabled = createMemo(() => !!props.disabled);
  const modal = createMemo(() => !!props.modal);
  const lockScroll = createMemo(() => props.lockScroll ?? true);

  // 打开期间默认锁定页面滚动:文档滚动被锁、浮层之外的滚轮/触摸被拦截,
  // 但浮层自身仍可滚动。传 lockScroll={false} 可关闭该行为。
  useScrollLock(() => open() && lockScroll(), {
    allowedSelector: '[data-slot="popover-content"]',
  });

  const [reference, setReference] = createSignal<Element>();
  const [floating, setFloating] = createSignal<HTMLElement>();

  // 非 modal Popover 关闭时若焦点掉回 body（Escape/程序化关闭），还给触发器；
  // 外部点击的目标不算"丢焦点"，不抢。
  let previousOpen: boolean | undefined;
  createEffect(
    () => ({ open: open(), reference: reference() }),
    ({ open: isOpen, reference: el }) => {
      const wasOpen = previousOpen;
      previousOpen = isOpen;
      if (!wasOpen || isOpen) return;
      const active = document.activeElement;
      const insideClosingContent =
        active instanceof Element &&
        active.closest('[data-slot="popover-content"]') !== null;
      if (active !== document.body && !insideClosingContent) return;
      if (el instanceof HTMLElement) el.focus({ preventScroll: true });
    },
  );

  const commit = (
    next: boolean,
    reason: PopoverChangeEventReason = "none",
    event?: Event,
  ) => {
    const details = createChangeEventDetails(reason, event);
    // 先回调再落状态：调用方可以在 details.cancel() 里否决本次变更。
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (props.open === undefined) setInternalOpen(next);
  };

  const openPopover = (reason?: PopoverChangeEventReason, event?: Event) => {
    if (disabled()) return;
    commit(true, reason, event);
  };

  const closePopover = (reason?: PopoverChangeEventReason, event?: Event) => {
    commit(false, reason, event);
  };

  const togglePopover = (reason?: PopoverChangeEventReason, event?: Event) => {
    if (disabled()) return;
    commit(!open(), reason, event);
  };

  const contentId = `popover-${createUniqueId()}`;
  const [titleId, setTitleId] = createSignal<string>();
  const [descriptionId, setDescriptionId] = createSignal<string>();

  const ctx: PopoverContextValue = {
    open,
    disabled,
    modal,
    contentId,
    titleId,
    setTitleId,
    descriptionId,
    setDescriptionId,
    reference,
    setReference,
    floating,
    setFloating,
    openPopover,
    closePopover,
    togglePopover,
  };

  return <PopoverContext value={ctx}>{props.children}</PopoverContext>;
}
