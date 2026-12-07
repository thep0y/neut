import { createMemo, type Accessor } from "solid-js";

/** `{ items: T[] }` 形态的分组对象；不是分组则返回 undefined */
function getGroupItems<T>(item: T): T[] | undefined {
  if (!item || typeof item !== "object") return undefined;
  const maybe = item as unknown as { items?: unknown };
  return Array.isArray(maybe.items) ? (maybe.items as T[]) : undefined;
}

export interface UseComboboxFilteringOptions<T> {
  items: Accessor<T[]>;
  itemToStringValue: Accessor<(item: T) => string>;
  filterValue: Accessor<string>;
}

/**
 * 分组展开 + 输入过滤 + 过滤结果下标表。
 *
 * 键盘/高亮/Enter 需要的是“可选中的叶子项”；分组渲染仍由
 * ComboboxList + ComboboxCollection 负责，这里只做数据展开。
 */
export function useComboboxFiltering<T>(
  options: UseComboboxFilteringOptions<T>,
) {
  const isGrouped = createMemo(() =>
    options.items().some((item) => getGroupItems(item) !== undefined),
  );

  const flatItems = createMemo(() => {
    const all = options.items();
    if (!isGrouped()) return all;
    const flat: T[] = [];
    for (const group of all) {
      const groupItems = getGroupItems(group);
      if (groupItems) flat.push(...groupItems);
    }
    return flat;
  });

  const filteredItems = createMemo(() => {
    const query = options.filterValue().toLowerCase().trim();
    if (!query) return flatItems();
    return flatItems().filter((item) =>
      options.itemToStringValue()(item).toLowerCase().includes(query),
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

  return { isGrouped, flatItems, filteredItems, getItemIndex };
}
