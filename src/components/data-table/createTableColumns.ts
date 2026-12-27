import { createMemo, createProjection, type Accessor } from "solid-js";
import type { Column, ColumnDef, FilterFn } from "./data-table.types";
import { compareValues } from "./data-table.utils";
import type { TableStateAccessors } from "./createTableState";

interface TableColumns<TData> {
  allColumns: Column<TData>[];
  visibleColumns: Accessor<Column<TData>[]>;
  getColumn: (id: string) => Column<TData> | undefined;
  getAccessor: (id: string) => ((row: TData) => unknown) | undefined;
  getComparator: (id: string) => ((a: TData, b: TData) => number) | undefined;
  getFilterFn: (id: string) => FilterFn<TData> | undefined;
}

/**
 * 构建列对象，并把「数据访问 / 比较 / 过滤」的实现细节放到按 id 索引的 map 里，
 * 不挂在公开的 Column 上。列对象自身只负责列语义（排序、显隐、过滤值）。
 */
export function createTableColumns<TData>(options: {
  columns: ColumnDef<TData>[] | Accessor<ColumnDef<TData>[]>;
  state: TableStateAccessors;
}): TableColumns<TData> {
  const { state } = options;
  const accessors = new Map<string, (row: TData) => unknown>();
  const comparators = new Map<string, (a: TData, b: TData) => number>();
  const filterFns = new Map<string, FilterFn<TData>>();
  const defs = createMemo(() =>
    typeof options.columns === "function" ? options.columns() : options.columns,
  );

  const allColumns = createMemo<Column<TData>[]>(() => {
    accessors.clear();
    comparators.clear();
    filterFns.clear();
    return defs().map((def, index) => {
      const id = def.id ?? def.accessorKey ?? String(index);
      const accessor =
        def.accessorFn ??
        ((row: TData) =>
          def.accessorKey !== undefined
            ? (row as Record<string, unknown>)[def.accessorKey]
            : undefined);
      accessors.set(id, accessor);

      if (typeof def.filterFn === "function") filterFns.set(id, def.filterFn);

      comparators.set(id, (a, b) => {
        const fn = def.sortingFn;
        if (typeof fn === "function") return fn(accessor(a), accessor(b));
        if (fn === "alphanumeric") {
          return String(accessor(a) ?? "").localeCompare(
            String(accessor(b) ?? ""),
            undefined,
            { numeric: true },
          );
        }
        if (fn === "text") {
          return String(accessor(a) ?? "").localeCompare(
            String(accessor(b) ?? ""),
          );
        }
        return compareValues(accessor(a), accessor(b));
      });

      const column: Column<TData> = {
        id,
        columnDef: def,
        getCanSort: () => def.enableSorting !== false,
        getIsSorted: () => sortFlags[id] || false,
        toggleSorting: (desc) => {
          if (def.enableSorting === false) return;
          const entry = state.sorting().find((s) => s.id === id);
          if (desc === undefined) {
            if (!entry) state.setSorting([{ id, desc: false }]);
            else if (!entry.desc) state.setSorting([{ id, desc: true }]);
            else state.setSorting([]);
            return;
          }
          state.setSorting([{ id, desc }]);
        },
        getCanHide: () => def.enableHiding !== false,
        getIsVisible: () => visibilityFlags[id] !== false,
        toggleVisibility: (value) => {
          if (def.enableHiding === false) return;
          const visible = state.columnVisibility()[id] !== false;
          state.setColumnVisibility({
            ...state.columnVisibility(),
            [id]: value ?? !visible,
          });
        },
        getFilterValue: () => filterFlags[id],
        setFilterValue: (value) => {
          const others = state.columnFilters().filter((f) => f.id !== id);
          state.setColumnFilters(
            value === undefined || value === ""
              ? others
              : [...others, { id, value }],
          );
        },
      };

      return column;
    });
  });

  /**
   * 每列的排序/可见/过滤值用 store projection 按 column.id 分片。
   * 之前每个 Column 都读完整 sorting/columnVisibility/columnFilters 数组，
   * 切换一列会让所有列（以及所有表头）重跑；投影后只通知对应列叶子。
   */
  const visibilityFlags = createProjection<Record<string, boolean>>((draft) => {
    const visibility = state.columnVisibility();
    for (const column of allColumns()) {
      const visible = visibility[column.id] !== false;
      if (draft[column.id] !== visible) draft[column.id] = visible;
    }
  }, {});
  const sortFlags = createProjection<Record<string, "" | "asc" | "desc">>(
    (draft) => {
      const sorting = state.sorting();
      for (const column of allColumns()) {
        const entry = sorting.find((item) => item.id === column.id);
        const value = entry ? (entry.desc ? "desc" : "asc") : "";
        if (draft[column.id] !== value) draft[column.id] = value;
      }
    },
    {},
  );
  const filterFlags = createProjection<Record<string, unknown>>((draft) => {
    const filters = state.columnFilters();
    for (const column of allColumns()) {
      const value = filters.find((item) => item.id === column.id)?.value ?? "";
      if (draft[column.id] !== value) draft[column.id] = value;
    }
  }, {});

  const byId = createMemo(
    () => new Map(allColumns().map((column) => [column.id, column])),
  );

  // 让读取 accessor/comparator/filterFn 的派生计算订阅列定义变化；
  // 这些 map 在 allColumns 内原地重建，本身不是响应式源。
  const columnMaps = createMemo(() => {
    allColumns();
    return { accessors, comparators, filterFns };
  });

  const visibleColumns = createMemo(() =>
    allColumns().filter((column) => column.getIsVisible()),
  );

  return {
    get allColumns() {
      return allColumns();
    },
    visibleColumns,
    getColumn: (id) => byId().get(id),
    getAccessor: (id) => columnMaps().accessors.get(id),
    getComparator: (id) => columnMaps().comparators.get(id),
    getFilterFn: (id) => columnMaps().filterFns.get(id),
  };
}
