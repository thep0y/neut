import { createMemo, createProjection, type Accessor } from "solid-js";

export interface UseComboboxItemFlagsOptions<T> {
  value: Accessor<T | T[] | null | undefined>;
  filteredItems: Accessor<T[]>;
  activeIndex: Accessor<number>;
}

/**
 * 选中项列表 + 按 index 分片的 active/selected 标记投影。
 *
 * 每个 ComboboxItem 只读自己 index 的叶子：高亮或勾选变化只通知变化的项，
 * 不再让整个下拉列表重跑（filteredItems 变化时下标表才重建）。
 */
export function useComboboxItemFlags<T>(
  options: UseComboboxItemFlagsOptions<T>,
) {
  const selectedItems = createMemo(() => {
    const current = options.value();
    if (current == null) return [] as T[];
    return Array.isArray(current) ? current : [current];
  });

  const isSelected = (item: T) =>
    selectedItems().some((selected) => selected === item);

  const itemIndex = createMemo(() => {
    const map = new Map<T, number>();
    options.filteredItems().forEach((item, index) => {
      map.set(item, index);
    });
    return map;
  });

  const itemFlags = createProjection<
    Record<string, { active: boolean; selected: boolean }>
  >((draft) => {
    const list = options.filteredItems();
    const active = options.activeIndex();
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

  return {
    selectedItems,
    isSelected,
    isItemActive,
    isItemSelected,
  };
}
