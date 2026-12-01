import {
  untrack,
  createMemo,
  createProjection,
  createSignal,
  createStore,
  createUniqueId,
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

  // 输入框文本是 value 的派生值 + 用户正在编辑时的临时覆盖：
  // - 没有覆盖时直接显示当前 value 的文本（受控 value 外部变化会自动跟随）；
  // - 用户输入时记录当时的 value 快照；value 一旦变化，覆盖自动失效。
  // 这样不需要 effect 回写 inputValue（避免 EFFECT_RELAY_TEAR / 受控失步）。
  const [editing, setEditing] = createSignal<{
    value: T | T[] | null | undefined;
    text: string;
  } | null>(null);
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

  const selectedText = createMemo(() => {
    const current = value();
    return current == null || Array.isArray(current)
      ? ""
      : itemToStringValue()(current as T);
  });
  const inputValue = createMemo(() => {
    const draft = editing();
    if (draft !== null && draft.value === value()) return draft.text;
    return selectedText();
  });
  const setInputValue = (text: string) => setEditing({ value: value(), text });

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

  // 过滤结果下标表：item hover 时 O(1) 定位，避免每次 indexOf 全表扫描。
  const filteredIndex = createMemo(() => {
    const map = new Map<T, number>();
    filteredItems().forEach((item, index) => {
      map.set(item, index);
    });
    return map;
  });
  const getItemIndex = (item: T) => filteredIndex().get(item);

  // 禁用项按 optionId 存到 store 的布尔叶子：每个 item 只订阅自己的 key，
  // 不再每次注册都复制整个 Set 并让所有 item 重跑。
  const [disabledMap, setDisabledMap] = createStore<Record<string, boolean>>(
    {},
  );
  const [disabledVersion, setDisabledVersion] = createSignal(0);
  const isItemDisabled = (item: T) => !!disabledMap[optionId(item)];
  const registerItemDisabled = (item: T) => {
    const id = optionId(item);
    setDisabledMap((draft) => {
      draft[id] = true;
    });
    setDisabledVersion((version) => version + 1);
    return () => {
      setDisabledMap((draft) => {
        draft[id] = false;
      });
      setDisabledVersion((version) => version + 1);
    };
  };

  /**
   * 高亮 = 用户覆盖 + 派生默认值的组合：
   * - 用户键盘/悬停写入 override（带当前 open/filter/disabled 快照 token）；
   * - token 变化（打开、过滤、禁用项变化）后旧 override 自动失效，
   *   退回 autoHighlight 派生的第一个可用项；
   * - 关闭时 derive 直接给 -1，不需要 effect 复位。
   *
   * 这样 autoHighlight 不再用 effect 回写内部下标，也避免了下游先看到
   * “新过滤结果 + 旧高亮”的撕裂帧。
   */
  // autoHighlight 需要随过滤结果重新落点，因此 token 包含过滤器快照；
  // 非 auto 模式下用户高亮跨过滤保留（与旧的内置 signal 行为一致）。
  const activeToken = createMemo(() =>
    autoHighlight()
      ? {
          open: open(),
          filtered: filteredItems(),
          disabled: disabledVersion(),
        }
      : { open: open() },
  );
  const autoActiveIndex = createMemo(() => {
    if (!open() || !autoHighlight()) return -1;
    const list = filteredItems();
    return list.findIndex((item) => !isItemDisabled(item));
  });
  const [activeOverride, setActiveOverride] = createSignal<{
    token: unknown;
    index: number;
  }>();
  const activeIndex = createMemo(() => {
    if (!open()) return -1;
    const override = activeOverride();
    if (override && override.token === activeToken()) return override.index;
    return autoActiveIndex();
  });
  const setActiveIndex = (index: number) =>
    setActiveOverride({ token: activeToken(), index });
  const selectedItems = createMemo(() => {
    const current = value();
    if (current == null) return [] as T[];
    return Array.isArray(current) ? current : [current];
  });

  const isSelected = (item: T) =>
    selectedItems().some((selected) => selected === item);

  /**
   * 过滤结果的下标表 + 按 index 分片的 active/selected 标记投影。
   * 每个 ComboboxItem 只读自己 index 的叶子：高亮或勾选变化只通知变化的项，
   * 不再让整个下拉列表重跑（filteredItems 变化时下标表才重建）。
   */
  const itemIndex = createMemo(() => {
    const map = new Map<T, number>();
    filteredItems().forEach((item, index) => {
      map.set(item, index);
    });
    return map;
  });
  const itemFlags = createProjection<
    Record<string, { active: boolean; selected: boolean }>
  >((draft) => {
    const list = filteredItems();
    const active = activeIndex();
    const selected = selectedItems();
    for (let index = 0; index < list.length; index++) {
      const key = String(index);
      const next = {
        active: index === active,
        selected: selected.some((item) => item === list[index]),
      };
      const current = draft[key];
      if (!current) {
        draft[key] = next;
      } else {
        if (current.active !== next.active) current.active = next.active;
        if (current.selected !== next.selected)
          current.selected = next.selected;
      }
    }
  }, {});
  const isItemActive = (item: T) => {
    const index = itemIndex().get(item);
    return index !== undefined && itemFlags[String(index)]?.active === true;
  };
  const isItemSelected = (item: T) => {
    const index = itemIndex().get(item);
    return index !== undefined && itemFlags[String(index)]?.selected === true;
  };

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
    isItemActive,
    getItemIndex,
    isItemSelected,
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
