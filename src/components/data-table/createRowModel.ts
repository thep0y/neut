import { createEffect, createMemo, type Accessor } from "solid-js";
import type { Column, Row } from "./data-table.types";
import { includesFilterValue } from "./data-table.utils";
import type { TableStateAccessors } from "./createTableState";

/**
 * 行模型流水线：core → filtered → sorted → page，逐级 createMemo。
 * 过滤/排序的实现细节（访问器、比较器、过滤函数）由外部注入。
 */
export function createRowModel<TData>(options: {
  coreRows: Accessor<Row<TData>[]>;
  state: TableStateAccessors;
  getColumn: (id: string) => Column<TData> | undefined;
  getAccessor: (id: string) => ((row: TData) => unknown) | undefined;
  getComparator: (id: string) => ((a: TData, b: TData) => number) | undefined;
  getFilterFn: (
    id: string,
  ) => ((row: TData, value: unknown) => boolean) | undefined;
}): {
  filteredRows: Accessor<Row<TData>[]>;
  sortedRows: Accessor<Row<TData>[]>;
  pageRows: Accessor<Row<TData>[]>;
  pageCount: Accessor<number>;
} {
  const { state } = options;

  const filteredRows = createMemo(() => {
    const filters = state.columnFilters();
    if (filters.length === 0) return options.coreRows();
    return options.coreRows().filter((row) =>
      filters.every((filter) => {
        const column = options.getColumn(filter.id);
        if (!column) return true;
        if (column.columnDef.enableColumnFilter === false) return true;
        const customFn = options.getFilterFn(filter.id);
        if (customFn) return customFn(row.original, filter.value);
        return includesFilterValue(
          options.getAccessor(filter.id)?.(row.original),
          filter.value,
        );
      }),
    );
  });

  const sortedRows = createMemo(() => {
    const entries = state.sorting();
    if (entries.length === 0) return filteredRows();
    const list = [...filteredRows()];
    list.sort((a, b) => {
      for (const entry of entries) {
        const comparator = options.getComparator(entry.id);
        if (!comparator) continue;
        const diff = comparator(a.original, b.original);
        if (diff !== 0) return entry.desc ? -diff : diff;
      }
      return 0;
    });
    return list;
  });

  // 空表 pageCount 必须是 0：消费方常用 pageCount === 0 判断空态。
  const pageCount = createMemo(() =>
    Math.ceil(filteredRows().length / state.pagination().pageSize),
  );

  // 过滤后页数变小时把页码收敛回合法范围。
  // compute 只取快照（页数 + 当前分页），写回放在未跟踪的 effect 阶段——
  // Solid 2 不允许在 effect compute / memo 这类受追踪作用域里写状态。
  createEffect(
    () => ({ count: pageCount(), current: state.pagination() }),
    ({ count, current }) => {
      const maxIndex = Math.max(0, count - 1);
      if (current.pageIndex > maxIndex) {
        state.setPagination({ ...current, pageIndex: maxIndex });
      }
    },
  );

  const pageRows = createMemo(() => {
    const { pageIndex, pageSize } = state.pagination();
    const start = pageIndex * pageSize;
    return sortedRows().slice(start, start + pageSize);
  });

  return { filteredRows, sortedRows, pageRows, pageCount };
}
