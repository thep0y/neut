import { renderHook } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { createTableState } from "~/components/data-table/createTableState";
import type {
  ColumnFiltersState,
  PaginationState,
  RowSelectionState,
  SortingState,
} from "~/components/data-table/data-table.types";
import { createEffect, createSignal, flush } from "solid-js";

/**
 * 状态切片：每个 setter 都要"写内部 signal + 转发 onChange"，
 * 且初始值要么来自 initialState，要么走内置默认。
 */
/** 状态切片本身不关心数据与列，但 CreateTableOptions 要求它们存在 */
const base = { data: () => [], columns: [] };

describe("createTableState - 初始值", () => {
  it("没有 initialState 时给内置默认", () => {
    const { result } = renderHook(() => createTableState({ ...base }));

    flush();

    expect(result.sorting()).toEqual([]);
    flush();
    expect(result.columnFilters()).toEqual([]);
    flush();
    expect(result.columnVisibility()).toEqual({});
    flush();
    expect(result.rowSelection()).toEqual({});
    flush();
    expect(result.pagination()).toEqual({ pageIndex: 0, pageSize: 10 });
  });

  it("initialState 的各切片都会被采用（含空对象兜底）", () => {
    const { result } = renderHook(() =>
      createTableState({
        ...base,
        initialState: {
          sorting: [{ id: "name", desc: true }],
          columnFilters: [{ id: "city", value: "上海" }],
          columnVisibility: { age: false },
          rowSelection: { "0": true },
          pagination: { pageIndex: 2, pageSize: 5 },
        },
      }),
    );

    flush();

    expect(result.sorting()).toEqual([{ id: "name", desc: true }]);
    flush();
    expect(result.columnFilters()).toEqual([{ id: "city", value: "上海" }]);
    flush();
    expect(result.columnVisibility()).toEqual({ age: false });
    flush();
    expect(result.rowSelection()).toEqual({ "0": true });
    flush();
    expect(result.pagination()).toEqual({ pageIndex: 2, pageSize: 5 });
  });
});

describe("createTableState - setter 与 onChange", () => {
  const sorting: SortingState = [{ id: "a", desc: false }];
  const filters: ColumnFiltersState = [{ id: "b", value: 1 }];
  const selection: RowSelectionState = { "1": true };
  const pagination: PaginationState = { pageIndex: 1, pageSize: 20 };

  it("每个切片都会更新自身并转发 onChange", () => {
    const onSortingChange = vi.fn();
    const onColumnFiltersChange = vi.fn();
    const onColumnVisibilityChange = vi.fn();
    const onRowSelectionChange = vi.fn();
    const onPaginationChange = vi.fn();
    const { result } = renderHook(() =>
      createTableState({
        ...base,
        onSortingChange,
        onColumnFiltersChange,
        onColumnVisibilityChange,
        onRowSelectionChange,
        onPaginationChange,
      }),
    );

    result.setSorting(sorting);
    result.setColumnFilters(filters);
    result.setColumnVisibility({ a: false });
    result.setRowSelection(selection);
    result.setPagination(pagination);

    flush();

    expect(result.sorting()).toEqual(sorting);
    flush();
    expect(result.columnFilters()).toEqual(filters);
    flush();
    expect(result.columnVisibility()).toEqual({ a: false });
    flush();
    expect(result.rowSelection()).toEqual(selection);
    flush();
    expect(result.pagination()).toEqual(pagination);

    flush();

    expect(onSortingChange).toHaveBeenCalledWith(sorting);
    flush();
    expect(onColumnFiltersChange).toHaveBeenCalledWith(filters);
    flush();
    expect(onColumnVisibilityChange).toHaveBeenCalledWith({ a: false });
    flush();
    expect(onRowSelectionChange).toHaveBeenCalledWith(selection);
    flush();
    expect(onPaginationChange).toHaveBeenCalledWith(pagination);
  });

  it("没有传 onChange 时 setter 仍然可用", () => {
    const { result } = renderHook(() => createTableState({ ...base }));

    flush();

    expect(() => {
      result.setSorting(sorting);
      result.setColumnFilters(filters);
      result.setColumnVisibility({ x: true });
      result.setRowSelection(selection);
      result.setPagination(pagination);
    }).not.toThrow();

    flush();

    expect(result.sorting()).toEqual(sorting);
  });
});

describe("createTableState - 受控切片", () => {
  it("传入 state.sorting 时只回调，外部回写后才更新", () => {
    const [sorting, setSorting] = createSignal<SortingState>([
      { id: "name", desc: false },
    ]);
    const onSortingChange = vi.fn();
    const state = {
      get sorting() {
        return sorting();
      },
    };
    const { result } = renderHook(() =>
      createTableState({ ...base, state, onSortingChange }),
    );
    flush();

    const next: SortingState = [{ id: "age", desc: true }];
    result.setSorting(next);
    flush();

    expect(onSortingChange).toHaveBeenCalledWith(next);
    expect(result.sorting()).toEqual([{ id: "name", desc: false }]);

    setSorting(next);
    flush();
    expect(result.sorting()).toEqual(next);
  });
});

describe("createTableState - 其他受控切片", () => {
  it("filters/visibility/selection/pagination 受控时只回调", () => {
    const [filters, setFilters] = createSignal<ColumnFiltersState>([]);
    const [visibility, setVisibility] = createSignal({});
    const [selection, setSelection] = createSignal<RowSelectionState>({});
    const [pagination, setPagination] = createSignal<PaginationState>({
      pageIndex: 0,
      pageSize: 10,
    });
    const onColumnFiltersChange = vi.fn();
    const onColumnVisibilityChange = vi.fn();
    const onRowSelectionChange = vi.fn();
    const onPaginationChange = vi.fn();
    const state = {
      get columnFilters() {
        return filters();
      },
      get columnVisibility() {
        return visibility();
      },
      get rowSelection() {
        return selection();
      },
      get pagination() {
        return pagination();
      },
    };
    const { result } = renderHook(() =>
      createTableState({
        ...base,
        state,
        onColumnFiltersChange,
        onColumnVisibilityChange,
        onRowSelectionChange,
        onPaginationChange,
      }),
    );
    flush();

    result.setColumnFilters([{ id: "a", value: 1 }]);
    result.setColumnVisibility({ a: false });
    result.setRowSelection({ "0": true });
    result.setPagination({ pageIndex: 2, pageSize: 5 });
    flush();

    expect(result.columnFilters()).toEqual([]);
    expect(result.columnVisibility()).toEqual({});
    expect(result.rowSelection()).toEqual({});
    expect(result.pagination()).toEqual({ pageIndex: 0, pageSize: 10 });
    expect(onColumnFiltersChange).toHaveBeenCalledTimes(1);
    expect(onColumnVisibilityChange).toHaveBeenCalledTimes(1);
    expect(onRowSelectionChange).toHaveBeenCalledTimes(1);
    expect(onPaginationChange).toHaveBeenCalledTimes(1);

    setFilters([{ id: "b", value: 2 }]);
    setVisibility({ b: true });
    setSelection({ "1": true });
    setPagination({ pageIndex: 1, pageSize: 20 });
    flush();
    expect(result.columnFilters()).toEqual([{ id: "b", value: 2 }]);
    expect(result.columnVisibility()).toEqual({ b: true });
    expect(result.rowSelection()).toEqual({ "1": true });
    expect(result.pagination()).toEqual({ pageIndex: 1, pageSize: 20 });
  });
});

describe("createTableState - 行选中投影", () => {
  it("切换一行只通知该行的选中叶子", () => {
    const runs = { "0": 0, "1": 0, "2": 0 };
    const { result } = renderHook(() => {
      const state = createTableState({
        ...base,
        initialState: { rowSelection: { "0": true } },
      });
      for (const id of ["0", "1", "2"] as const) {
        createEffect(
          () => state.isRowSelected(id),
          () => {
            runs[id]++;
          },
        );
      }
      return state;
    });
    flush();

    const baseline = { ...runs };
    result.setRowSelection({ "0": true, "1": true });
    flush();
    expect(runs).toEqual({ ...baseline, "1": baseline["1"] + 1 });

    result.setRowSelection({ "1": true });
    flush();
    expect(runs).toEqual({
      "0": baseline["0"] + 1,
      "1": baseline["1"] + 1,
      "2": baseline["2"],
    });
  });
});
