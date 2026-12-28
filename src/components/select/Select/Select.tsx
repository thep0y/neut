import {
  createEffect,
  createMemo,
  createProjection,
  createSignal,
  createStore,
  createUniqueId,
  untrack,
} from "solid-js";
import { useScrollLock } from "~/hooks";
import { createChangeEventDetails } from "~/utils";
import { SelectContext } from "./Select.context";
import type {
  SelectContextValue,
  SelectItemMeta,
  SelectOpenChangeReason,
  SelectOptionValue,
  SelectProps,
  SelectValueChangeReason,
} from "./Select.types";
import type { JSX } from "@solidjs/web";

/**
 * Select 根组件：不渲染任何 DOM，只负责状态管理 + 提供 context。
 * 真正的展示交给 <SelectTrigger>/<SelectValue>/<SelectContent>/<SelectItem>。
 *
 * 泛型 T 约束为 string | number，用于约束 value / defaultValue /
 * onValueChange / SelectItem.value 的类型。
 *
 * @example
 * ```tsx
 * <Select value={fruit()} onValueChange={setFruit}>
 *   <SelectTrigger>
 *     <SelectValue placeholder="选择一个水果" />
 *   </SelectTrigger>
 *   <SelectContent>
 *     <SelectItem value="apple">苹果</SelectItem>
 *   </SelectContent>
 * </Select>
 * ```
 */
export function Select<T extends SelectOptionValue = string>(
  props: SelectProps<T>,
): JSX.Element {
  // 与 Combobox 一致：内部值按 unknown 存，读取侧按受控/非受控收窄。
  // defaultValue 是初始种子：untrack 声明只读一次的一次性快照，父组件后续改
  // default 不应覆盖本地选择（直接读 props 会触发 STRICT_READ_UNTRACKED）。
  const [internalValue, setInternalValue] = createSignal<unknown>(
    untrack(() => props.defaultValue),
  );
  const currentValue = () =>
    props.value !== undefined
      ? props.value
      : (internalValue() as T | undefined);
  const value = createMemo<T | undefined>(() => currentValue() ?? undefined);

  const setValue = (
    v: T,
    reason: SelectValueChangeReason = "item-press",
    event?: Event,
  ) => {
    const details = createChangeEventDetails(
      reason,
      event,
      reference() as Element | undefined,
    );
    props.onValueChange?.(v, details);
    if (details.isCanceled) return false;
    if (props.value === undefined) setInternalValue(v as unknown);
    return true;
  };

  // defaultOpen 同理：只读一次作为初始种子，父级后续改 default 不覆盖本地开关状态。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  const open = createMemo(() =>
    props.open !== undefined ? props.open : internalOpen(),
  );
  const disabled = createMemo(() => !!props.disabled);
  const lockScroll = createMemo(() => props.lockScroll ?? true);

  // 打开期间默认锁定页面滚动：锁住文档滚动并拦截浮层之外的滚轮/触摸，
  // 面板自身仍可滚动。传 lockScroll={false} 可关闭该行为。
  useScrollLock(() => open() && lockScroll(), {
    allowedSelector: '[data-slot="select-content"]',
  });

  const setOpen = (
    next: boolean,
    reason: SelectOpenChangeReason = "none",
    event?: Event,
  ) => {
    const details = createChangeEventDetails(
      reason,
      event,
      reference() as Element | undefined,
    );
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return false;
    if (props.open === undefined) setInternalOpen(next);
    return true;
  };

  const [reference, setReference] = createSignal<Element>();
  const [floating, setFloating] = createSignal<HTMLElement>();
  const [activeValue, setActiveValue] = createSignal<T>();
  const [items, setItems] = createStore<SelectItemMeta<SelectOptionValue>[]>(
    [],
  );
  /**
   * 选中/高亮标记用 store 投影按 value 分片：每个 SelectItem 只读自己的
   * 叶子，键盘移动高亮时不会让 200+ 个选项全部重跑（O(n) 扇出 → O(1)）。
   * 只写变化的叶子，避免整表替换导致的重复通知。
   */
  const itemFlags = createProjection<
    Record<string, { selected: boolean; active: boolean }>
  >((draft) => {
    for (const item of items) {
      const key = itemFlagKey(item.value);
      const selected = value() === item.value;
      const active = activeValue() === item.value;
      const current = draft[key];
      if (!current) {
        draft[key] = { selected, active };
      } else {
        if (current.selected !== selected) current.selected = selected;
        if (current.active !== active) current.active = active;
      }
    }
  }, {});
  const isSelectedFlag = (v: SelectOptionValue) =>
    itemFlags[itemFlagKey(v)]?.selected === true;
  const isActiveFlag = (v: SelectOptionValue) =>
    itemFlags[itemFlagKey(v)]?.active === true;

  const contentId = `select-content-${createUniqueId()}`;
  const triggerId = `select-trigger-${createUniqueId()}`;
  const valueId = `select-value-${createUniqueId()}`;
  const optionIdPrefix = `select-option-${createUniqueId()}`;
  const optionIds = new Map<string, string>();
  let optionSeq = 0;
  const optionId = (v: SelectOptionValue) => {
    const key = itemFlagKey(v);
    const existing = optionIds.get(key);
    if (existing) return existing;
    const id = `${optionIdPrefix}-${optionSeq++}`;
    optionIds.set(key, id);
    return id;
  };
  // SelectValue 的文本派生变化会主动更新该标记，属于受控作用域内的刻意写入。
  const [valueMounted, setValueMounted] = createSignal(false, {
    ownedWrite: true,
  });

  // 最近一次注册过的 label：选项卸载后仍保留，供 deferItems 模式的
  // SelectValue 在选项未挂载时也能显示正确文本。
  const labelCache = new Map<SelectOptionValue, string>();

  const providedItems = () => props.items;
  const itemLabelMap = createMemo(() => {
    const map = new Map<SelectOptionValue, string>();
    for (const item of items) map.set(item.value, item.label);
    return map;
  });

  function itemFlagKey(value: SelectOptionValue): string {
    return `${typeof value}:${String(value)}`;
  }

  const upsertItem = (item: SelectItemMeta<SelectOptionValue>) => {
    labelCache.set(item.value, item.label);
    setItems((list) => {
      const idx = list.findIndex((it) => it.value === item.value);
      if (idx === -1) {
        list.push(item);
        return;
      }
      // 就地写叶子：不要 remove + push，等价字段的新对象会被诊断成
      // IMMUTABLE_UPDATE_IN_STORE（store 容器被整体替换）。
      const existing = list[idx]!;
      if (existing.label !== item.label) existing.label = item.label;
      if (existing.disabled !== item.disabled)
        existing.disabled = item.disabled;
    });
  };

  const unregisterItem = (itemValue: SelectOptionValue) => {
    setItems((list) => {
      const idx = list.findIndex((it) => it.value === itemValue);
      if (idx !== -1) list.splice(idx, 1);
    });
    // 选项 id 跟着 item 生命周期回收；已选值仍保留 label，避免 SelectValue 回退。
    optionIds.delete(itemFlagKey(itemValue));
    if (untrack(value) !== itemValue) labelCache.delete(itemValue);
  };

  // Escape/外部关闭时若焦点掉回 body，把焦点还给触发器（选项点选路径
  // 由 selectValue 自己处理）。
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
        active.closest('[data-slot="select-content"]') !== null;
      if (active !== document.body && !insideClosingContent) return;
      if (el instanceof HTMLElement) el.focus({ preventScroll: true });
    },
  );

  const close = (reason: SelectOpenChangeReason = "none", event?: Event) =>
    setOpen(false, reason, event);

  const closeAndFocusTrigger = (event?: Event) => {
    if (!setOpen(false, "item-press", event)) return;
    (reference() as HTMLElement | undefined)?.focus?.();
  };

  const selectValue = (v: SelectOptionValue, event?: Event) => {
    if (!setValue(v as T, "item-press", event)) return;
    closeAndFocusTrigger(event);
  };

  const ctx: SelectContextValue = {
    value: value as SelectContextValue["value"],
    setValue: setValue as SelectContextValue["setValue"],
    open,
    setOpen,
    disabled,
    contentId,
    triggerId,
    valueId,
    valueMounted,
    setValueMounted,
    reference,
    setReference,
    floating,
    setFloating,
    get items() {
      return items;
    },
    itemsProvided: () => props.items !== undefined,
    labelOf(value) {
      const registered = itemLabelMap().get(value);
      if (registered !== undefined) return registered;
      const provided = providedItems()?.find((it) => it.value === value)?.label;
      if (provided !== undefined) return provided;
      return labelCache.get(value);
    },
    upsertItem,
    unregisterItem,
    activeValue: activeValue as SelectContextValue["activeValue"],
    setActiveValue: setActiveValue as SelectContextValue["setActiveValue"],
    optionId: optionId as SelectContextValue["optionId"],
    isSelected: isSelectedFlag,
    isActive: isActiveFlag,
    selectValue,
    close,
  };

  return <SelectContext value={ctx}>{props.children}</SelectContext>;
}
