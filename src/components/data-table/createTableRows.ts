import { createMemo, type Accessor } from "solid-js";
import type { Cell, CellContext, Column, Row } from "./data-table.types";
import type { TableStateAccessors } from "./createTableState";

/**
 * 行对象构建与缓存：Row 按 id 缓存、身份稳定，配合 <For> 复用 DOM；
 * 选中态通过状态读取，不因勾选而重建行。
 */
export function createTableRows<TData>(options: {
  data: Accessor<TData[]>;
  getRowId?: (row: TData, index: number) => string;
  getAccessor: (id: string) => ((row: TData) => unknown) | undefined;
  getVisibleColumns: Accessor<Column<TData>[]>;
  state: TableStateAccessors;
}): { coreRows: Accessor<Row<TData>[]> } {
  const { state } = options;
  const cache = new Map<string, Row<TData>>();

  const buildRow = (original: TData, id: string): Row<TData> => {
    const getValue = (columnId: string) =>
      options.getAccessor(columnId)?.(original);
    // 单元格按 column.id 缓存：getVisibleCells 每次调用返回稳定 identity，
    // 消费者用 <For> 渲染单元格时不会因列显隐/其他状态变化整表重建。
    const cellCache = new Map<string, Cell<TData>>();

    const row: Row<TData> = {
      id,
      original,
      getValue,
      getIsSelected: () => state.isRowSelected(id),
      toggleSelected: (value) => {
        const current = state.rowSelection();
        const next = value ?? current[id] !== true;
        const selection = { ...current };
        // 只保存被选中的键；false 键会让 rowSelection/投影随历史行数膨胀。
        if (next) selection[id] = true;
        else delete selection[id];
        state.setRowSelection(selection);
      },
      getVisibleCells: () =>
        options.getVisibleColumns().map((column) => {
          const columnId = column.id;
          const cached = cellCache.get(columnId);
          if (cached?.column === column) return cached;
          const cell: Cell<TData> = {
            id: `${id}:${columnId}`,
            column,
            row,
            getValue: () => getValue(columnId),
            render: () => {
              const value = getValue(columnId);
              if (column.columnDef.cell) {
                const ctx: CellContext<TData> = {
                  row,
                  column,
                  getValue: () => getValue(columnId),
                };
                return column.columnDef.cell(ctx);
              }
              return value == null ? null : String(value);
            },
          };
          cellCache.set(columnId, cell);
          return cell;
        }),
    };
    return row;
  };

  const coreRows = createMemo(() => {
    const rows = options.data();
    const seen = new Set<string>();
    const result = rows.map((original, index) => {
      const id = options.getRowId?.(original, index) ?? String(index);
      seen.add(id);
      const cached = cache.get(id);
      if (cached && cached.original === original) return cached;
      const row = buildRow(original, id);
      cache.set(id, row);
      return row;
    });
    for (const key of cache.keys()) {
      if (!seen.has(key)) cache.delete(key);
    }
    return result;
  });

  return { coreRows };
}
