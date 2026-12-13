import {
  createEffect,
  createProjection,
  createSignal,
  untrack,
  type Accessor,
} from "solid-js";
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

  const [sortingSignal, setSortingSignal] = createSignal<SortingState>(
    initial.sorting ?? [],
  );
  const [columnFiltersSignal, setColumnFiltersSignal] =
    createSignal<ColumnFiltersState>(initial.columnFilters ?? []);
  const [columnVisibilitySignal, setColumnVisibilitySignal] =
    createSignal<ColumnVisibilityState>(initial.columnVisibility ?? {});
  const [rowSelectionSignal, setRowSelectionSignal] =
    createSignal<RowSelectionState>(initial.rowSelection ?? {});
  const [paginationSignal, setPaginationSignal] = createSignal<PaginationState>(
    initial.pagination ?? { pageIndex: 0, pageSize: 10 },
  );

  // 传入对应切片即进入受控模式：读取走外部 state，setter 只回调不写内部。
  // 初始快照用 untrack 一次性读取，后续由 effect 跟踪 props；避免在渲染期
  // 直接读调用方的 signal 触发 STRICT_READ_UNTRACKED。
  const [controlledSorting, setControlledSorting] = createSignal(
    untrack(() => options.state?.sorting),
  );
  const [controlledFilters, setControlledFilters] = createSignal(
    untrack(() => options.state?.columnFilters),
  );
  const [controlledVisibility, setControlledVisibility] = createSignal(
    untrack(() => options.state?.columnVisibility),
  );
  const [controlledSelection, setControlledSelection] = createSignal(
    untrack(() => options.state?.rowSelection),
  );
  const [controlledPagination, setControlledPagination] = createSignal(
    untrack(() => options.state?.pagination),
  );

  createEffect(
    () => options.state?.sorting,
    (value) => {
      setControlledSorting(value);
    },
  );
  createEffect(
    () => options.state?.columnFilters,
    (value) => {
      setControlledFilters(value);
    },
  );
  createEffect(
    () => options.state?.columnVisibility,
    (value) => {
      setControlledVisibility(value);
    },
  );
  createEffect(
    () => options.state?.rowSelection,
    (value) => {
      setControlledSelection(value);
    },
  );
  createEffect(
    () => options.state?.pagination,
    (value) => {
      setControlledPagination(value);
    },
  );

  const sorting = () => controlledSorting() ?? sortingSignal();
  const columnFilters = () => controlledFilters() ?? columnFiltersSignal();
  const columnVisibility = () =>
    controlledVisibility() ?? columnVisibilitySignal();
  const rowSelection = () => controlledSelection() ?? rowSelectionSignal();
  const pagination = () => controlledPagination() ?? paginationSignal();

  /**
   * 选中标记按 row id 分片：行组件只读自己的叶子，切换一行的勾选不会让
   * 整页所有行重跑（上一版每行都读 rowSelection() 整个对象）。
   * 取消勾选时把旧 key 写回 false，再清理/更新发生变化的叶子。
   */
  const selectionFlags = createProjection<Record<string, boolean>>((draft) => {
    const selection = rowSelection();
    for (const key of Object.keys(draft)) {
      if (!(key in selection) && draft[key]) delete draft[key];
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
      if (controlledSorting() === undefined) setSortingSignal(state);
      options.onSortingChange?.(state);
    },
    columnFilters,
    setColumnFilters: (state) => {
      if (controlledFilters() === undefined) setColumnFiltersSignal(state);
      options.onColumnFiltersChange?.(state);
    },
    columnVisibility,
    setColumnVisibility: (state) => {
      if (controlledVisibility() === undefined)
        setColumnVisibilitySignal(state);
      options.onColumnVisibilityChange?.(state);
    },
    rowSelection,
    isRowSelected,
    setRowSelection: (state) => {
      if (controlledSelection() === undefined) setRowSelectionSignal(state);
      options.onRowSelectionChange?.(state);
    },
    pagination,
    setPagination: (state) => {
      if (controlledPagination() === undefined) setPaginationSignal(state);
      options.onPaginationChange?.(state);
    },
  };
}
