import { createMemo, createSignal, untrack, type Accessor } from "solid-js";
import { useScrollLock } from "~/hooks";
import { createChangeEventDetails } from "~/utils";
import type { ComboboxOpenChangeReason, ComboboxProps } from "./Combobox.types";

export interface ComboboxOpenOptions<T> {
  props: ComboboxProps<T>;
  reference: Accessor<HTMLElement | undefined>;
}

/**
 * 开关、禁用与滚动锁。
 *
 * 打开期间默认锁定页面滚动：锁住文档滚动并拦截浮层之外的滚轮/触摸，
 * 面板自身仍可滚动。传 lockScroll={false} 可关闭该行为。
 */
export function useComboboxOpen<T>(options: ComboboxOpenOptions<T>) {
  // defaultOpen 只读一次作为初始值：untrack 声明一次性快照，
  // 父级后续改 default 不覆盖本地开关状态。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => options.props.defaultOpen ?? false),
  );
  const open = createMemo(() =>
    options.props.open !== undefined ? options.props.open : internalOpen(),
  );
  const disabled = createMemo(() => !!options.props.disabled);
  const autoHighlight = createMemo(() => !!options.props.autoHighlight);
  const lockScroll = createMemo(() => options.props.lockScroll ?? true);
  const multiple = createMemo(() => !!options.props.multiple);

  useScrollLock(() => open() && lockScroll(), {
    allowedSelector: '[data-slot="combobox-content"]',
  });

  const setOpen = (
    next: boolean,
    reason: ComboboxOpenChangeReason = "none",
    event?: Event,
  ) => {
    const details = createChangeEventDetails(
      reason,
      event,
      options.reference(),
    );
    options.props.onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (options.props.open === undefined) setInternalOpen(next);
  };

  return {
    open,
    setOpen,
    disabled,
    autoHighlight,
    lockScroll,
    multiple,
  };
}
