import { createProjection, createSignal, type Accessor } from "solid-js";
import type {
  ColumnFiltersState,
  ColumnVisibilityState,
  CreateTableOptions,
  PaginationState,
  RowSelectionState,
  SortingState,
} from "./data-table.types";

/** 表格状态切片：内部 signal + 对外 setter（并转发 onChange） */
export interface TableStateAccessors {
  sorting: Accessor<SortingState>;
  setSorting: (state: SortingState) => void;
  columnFilters: Accessor<ColumnFiltersState>;
  setColumnFilters: (state: ColumnFiltersState) => void;
  columnVisibility: Accessor<ColumnVisibilityState>;
  setColumnVisibility: (state: ColumnVisibilityState) => void;
  rowSelection: Accessor<RowSelectionState>;
  setRowSelection: (state: RowSelectionState) => void;
  /** 按 row id 读取选中标记：store 投影，只通知发生变化的行 */
  isRowSelected: (id: string) => boolean;
  pagination: Accessor<PaginationState>;
  setPagination: (state: PaginationState) => void;
}

export function createTableState<TData>(
  options: CreateTableOptions<TData>,
): TableStateAccessors {
  const initial = options.initialState ?? {};

  const [sorting, setSortingSignal] = createSignal<SortingState>(
    initial.sorting ?? [],
  );
  const [columnFilters, setColumnFiltersSignal] =
    createSignal<ColumnFiltersState>(initial.columnFilters ?? []);
  const [columnVisibility, setColumnVisibilitySignal] =
    createSignal<ColumnVisibilityState>(initial.columnVisibility ?? {});
  const [rowSelection, setRowSelectionSignal] = createSignal<RowSelectionState>(
    initial.rowSelection ?? {},
  );
  const [pagination, setPaginationSignal] = createSignal<PaginationState>(
    initial.pagination ?? { pageIndex: 0, pageSize: 10 },
  );

  /**
   * 选中标记按 row id 分片：行组件只读自己的叶子，切换一行的勾选不会让
   * 整页所有行重跑（上一版每行都读 rowSelection() 整个对象）。
   * 取消勾选时把旧 key 写回 false，再清理/更新发生变化的叶子。
   */
  const selectionFlags = createProjection<Record<string, boolean>>((draft) => {
    const selection = rowSelection();
    for (const key of Object.keys(draft)) {
      if (!(key in selection) && draft[key]) draft[key] = false;
    }
    for (const key of Object.keys(selection)) {
      const selected = selection[key] === true;
      if (draft[key] !== selected) draft[key] = selected;
    }
  }, {});
  const isRowSelected = (id: string) => selectionFlags[id] === true;

  return {
    sorting,
    setSorting: (state) => {
      setSortingSignal(state);
      options.onSortingChange?.(state);
    },
    columnFilters,
    setColumnFilters: (state) => {
      setColumnFiltersSignal(state);
      options.onColumnFiltersChange?.(state);
    },
    columnVisibility,
    setColumnVisibility: (state) => {
      setColumnVisibilitySignal(state);
      options.onColumnVisibilityChange?.(state);
    },
    rowSelection,
    isRowSelected,
    setRowSelection: (state) => {
      setRowSelectionSignal(state);
      options.onRowSelectionChange?.(state);
    },
    pagination,
    setPagination: (state) => {
      setPaginationSignal(state);
      options.onPaginationChange?.(state);
    },
  };
}
