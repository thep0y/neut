import { createMemo, type Accessor } from "solid-js";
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
  pageIndex: Accessor<number>;
} {
  const { state } = options;

  const filteredRows = createMemo(() => {
    const filters = state.columnFilters();
    if (filters.length === 0) return options.coreRows();
    // 先编译过滤条件（列/访问器/自定义函数），再逐行执行；避免每行重复
    // getColumn / getAccessor / getFilterFn 查表与条件分支。
    const compiled = filters
      .map((filter) => {
        const column = options.getColumn(filter.id);
        if (!column) return undefined;
        if (column.columnDef.enableColumnFilter === false) return undefined;
        return {
          filter,
          accessor: options.getAccessor(filter.id),
          filterFn: options.getFilterFn(filter.id),
        };
      })
      .filter((entry) => entry !== undefined);
    if (compiled.length === 0) return options.coreRows();
    return options
      .coreRows()
      .filter((row) =>
        compiled.every(({ filter, accessor, filterFn }) =>
          filterFn
            ? filterFn(row.original, filter.value)
            : includesFilterValue(accessor?.(row.original), filter.value),
        ),
      );
  });

  const sortedRows = createMemo(() => {
    const entries = state.sorting();
    if (entries.length === 0) return filteredRows();
    // 排序比较器同样只解析一次；缺失比较器的列直接跳过。
    const compiled = entries
      .map((entry) => ({
        entry,
        comparator: options.getComparator(entry.id),
      }))
      .filter((item) => item.comparator !== undefined);
    if (compiled.length === 0) return filteredRows();
    const list = [...filteredRows()];
    list.sort((a, b) => {
      for (const { entry, comparator } of compiled) {
        const diff = comparator!(a.original, b.original);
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

  // 页码越界时**读时钳制**，不要用 effect 回写 state：
  // 回写会让 pageRows 先按越界页码算出一帧空页，再由 effect 触发第二轮
  // （Solid 2 的 EFFECT_RELAY_TEAR / 中间态问题），消费方的 <For> 会整页重建。
  const pageIndex = createMemo(() => {
    const { pageIndex: current } = state.pagination();
    return Math.min(current, Math.max(0, pageCount() - 1));
  });

  const pageRows = createMemo(() => {
    const { pageSize } = state.pagination();
    const start = pageIndex() * pageSize;
    return sortedRows().slice(start, start + pageSize);
  });

  return { filteredRows, sortedRows, pageRows, pageCount, pageIndex };
}
