import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  untrack,
} from "solid-js";
import { useScrollLock } from "~/hooks";
import { createChangeEventDetails } from "~/utils";
import { ComboboxContext } from "./Combobox.context";
import type {
  ComboboxContextValue,
  ComboboxOpenChangeReason,
  ComboboxProps,
  ComboboxValueChangeReason,
} from "./Combobox.types";
import type { JSX } from "@solidjs/web";

const DEFAULT_ITEM_TO_STRING = (item: unknown) => String(item);

/** `{ items: T[] }` 形态的分组对象；不是分组则返回 undefined */
function getGroupItems<T>(item: T): T[] | undefined {
  if (!item || typeof item !== "object") return undefined;
  const maybe = item as unknown as { items?: unknown };
  return Array.isArray(maybe.items) ? (maybe.items as T[]) : undefined;
}

export function Combobox<T = unknown>(props: ComboboxProps<T>): JSX.Element {
  const items = createMemo(() => props.items);
  const itemToStringValue = createMemo(
    () => props.itemToStringValue ?? DEFAULT_ITEM_TO_STRING,
  );

  // 以下都是只当初始种子读取一次的派生值，后续由 value()/open() 等派生逻辑驱动；
  // 在组件体里直接读响应式 props 会被判为 STRICT_READ_UNTRACKED，用 untrack 声明意图。
  const initialValue = untrack(() =>
    props.value !== undefined ? props.value : props.defaultValue,
  );
  const [inputValue, setInputValue] = createSignal(
    untrack(() =>
      initialValue == null || Array.isArray(initialValue)
        ? ""
        : itemToStringValue()(initialValue as T),
    ),
  );
  const [filterValue, setFilterValue] = createSignal("");
  // 内部值按 unknown 存：createSignal 的泛型重载不接受含 undefined 的联合，
  // 而读取侧本来就要按受控/非受控收窄，没必要为此引入 any。
  const [internalValue, setInternalValue] = createSignal<unknown>(
    untrack(() => props.defaultValue ?? null),
  );
  const value = createMemo<T | T[] | null | undefined>(() =>
    props.value !== undefined
      ? props.value
      : (internalValue() as T | T[] | null | undefined),
  );

  const setValue = (
    next: T | T[] | null,
    reason: ComboboxValueChangeReason = "none",
    event?: Event,
  ): boolean => {
    const details = createChangeEventDetails(reason, event, reference());
    // 先回调再落状态：调用方可以在 details.cancel() 里否决本次变更
    props.onValueChange?.(next, details);
    if (details.isCanceled) return false;
    if (props.value === undefined) setInternalValue(next as unknown);
    return true;
  };

  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  const open = createMemo(() =>
    props.open !== undefined ? props.open : internalOpen(),
  );
  const disabled = createMemo(() => !!props.disabled);
  const autoHighlight = createMemo(() => !!props.autoHighlight);
  const lockScroll = createMemo(() => props.lockScroll ?? true);

  // 打开期间默认锁定页面滚动：锁住文档滚动并拦截浮层之外的滚轮/触摸，
  // 面板自身仍可滚动。传 lockScroll={false} 可关闭该行为。
  useScrollLock(() => open() && lockScroll(), {
    allowedSelector: '[data-slot="combobox-content"]',
  });

  const multiple = createMemo(() => !!props.multiple);
  const setOpen = (
    next: boolean,
    reason: ComboboxOpenChangeReason = "none",
    event?: Event,
  ) => {
    const details = createChangeEventDetails(reason, event, reference());
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (props.open === undefined) setInternalOpen(next);
  };

  /**
   * 高亮下标分两层：
   * - `internalActiveIndex` 只在打开期间真正被写入（键盘/过滤/悬停）；
   * - 对外的 `activeIndex` 用 memo 派生：关闭时同帧就是 -1。
   *
   * 之前关闭时用 effect 回写 `activeIndex = -1`：`aria-activedescendant` 是
   * Input 的 props 之一，effect 的补写会让它先带着旧下标渲染一帧再改 -1
   * （Solid 2 报 EFFECT_RELAY_TEAR）。派生后同一 flush 内即是一致值。
   */
  const [internalActiveIndex, setInternalActiveIndex] = createSignal(-1);
  const activeIndex = createMemo(() => (open() ? internalActiveIndex() : -1));
  const setActiveIndex = (index: number) => setInternalActiveIndex(index);
  const [reference, setReference] = createSignal<HTMLElement>();
  const [floating, setFloating] = createSignal<HTMLElement>();
  const contentId = `combobox-content-${createUniqueId()}`;
  const listId = `combobox-list-${createUniqueId()}`;
  // 选项 id 不能用 String(value) 派生：对象会变成 [object Object]，含空格的值
  // 会产生非法 id。用注册顺序生成唯一、无空白的 id。
  const optionIds = new Map<unknown, string>();
  let optionSeq = 0;
  const optionId = (value: unknown) => {
    const existing = optionIds.get(value);
    if (existing) return existing;
    const id = `${listId}-option-${optionSeq++}`;
    optionIds.set(value, id);
    return id;
  };

  /** 分组项的形状：`{ items: T[] }`，与 ComboboxCollection 的约定一致 */
  const isGrouped = createMemo(() =>
    items().some((item) => getGroupItems(item) !== undefined),
  );

  /**
   * 键盘/高亮/Enter 需要的是“可选中的叶子项”，不是分组对象。
   * 分组渲染仍由 ComboboxList + ComboboxCollection 负责，这里只做数据展开。
   */
  const flatItems = createMemo(() => {
    const all = items();
    if (!isGrouped()) return all;
    const flat: T[] = [];
    for (const group of all) {
      const groupItems = getGroupItems(group);
      if (groupItems) flat.push(...groupItems);
    }
    return flat;
  });

  const filteredItems = createMemo(() => {
    const query = filterValue().toLowerCase().trim();
    if (!query) return flatItems();
    return flatItems().filter((item) =>
      itemToStringValue()(item).toLowerCase().includes(query),
    );
  });

  const [disabledItems, setDisabledItems] = createSignal<Set<T>>(new Set());
  const isItemDisabled = (item: T) => disabledItems().has(item);
  const registerItemDisabled = (item: T) => {
    setDisabledItems((prev) => {
      const next = new Set(prev);
      next.add(item);
      return next;
    });
    return () => {
      setDisabledItems((prev) => {
        const next = new Set(prev);
        next.delete(item);
        return next;
      });
    };
  };

  // 关闭时复位内部下标，下一次打开和以前一样从 -1 开始；
  // 对外 activeIndex 已由 memo 在关闭时直接给出 -1，这里不需要、也不能再
  // 回写对外值（否则又是 effect 中转的撕裂）。
  createEffect(
    () => open(),
    (open) => {
      if (!open) setInternalActiveIndex(-1);
    },
  );

  // autoHighlight：打开或过滤结果变化时把高亮落到第一个可用项。
  // compute 只读依赖，apply 写 activeIndex；写入不会反过来触发本 effect。
  createEffect(
    () => ({
      open: open(),
      auto: autoHighlight(),
      filtered: filteredItems(),
      disabledItems: disabledItems(),
    }),
    ({ open: isOpen, auto, filtered, disabledItems: disabledSet }) => {
      if (!isOpen || !auto) return;
      const index = filtered.findIndex((item) => !disabledSet.has(item));
      if (index !== -1) setInternalActiveIndex(index);
    },
  );

  const selectedItems = createMemo(() => {
    const current = value();
    if (current == null) return [] as T[];
    return Array.isArray(current) ? current : [current];
  });

  const isSelected = (item: T) =>
    selectedItems().some((selected) => selected === item);

  const close = (reason: ComboboxOpenChangeReason = "none", event?: Event) =>
    setOpen(false, reason, event);

  const selectItem = (item: T, event?: Event) => {
    if (disabled() || isItemDisabled(item)) return;
    const applied = setValue(
      props.multiple
        ? isSelected(item)
          ? selectedItems().filter((selected) => selected !== item)
          : [...selectedItems(), item]
        : item,
      "item-press",
      event,
    );
    // 值变更被 cancel() 时，输入框的展示与关闭也不该跟着变，
    // 否则会出现"值没改但输入框被回填/面板被关掉"的不一致状态
    if (!applied) return;
    if (props.multiple) {
      setInputValue("");
      setFilterValue("");
    } else {
      setInputValue(itemToStringValue()(item));
      setFilterValue("");
      close("item-press", event);
    }
  };

  const ctx: ComboboxContextValue<T> = {
    items,
    flatItems,
    filteredItems,
    isGrouped,
    inputValue,
    setInputValue,
    filterValue,
    setFilterValue,
    open,
    setOpen,
    disabled,
    multiple,
    value,
    setValue,
    selectItem,
    isSelected,
    isItemDisabled,
    registerItemDisabled,
    itemToStringValue: (item) => itemToStringValue()(item),
    activeIndex,
    setActiveIndex,
    autoHighlight,
    reference,
    setReference,
    floating,
    setFloating,
    contentId,
    listId,
    optionId,
    close,
  };

  // 子组件不感知 T（它们统一以 unknown 消费），Provider 的类型按 context 声明收窄。
  return (
    <ComboboxContext value={ctx as unknown as ComboboxContextValue}>
      {props.children}
    </ComboboxContext>
  );
}
