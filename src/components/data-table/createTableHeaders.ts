import { createMemo, type Accessor } from "solid-js";
import type {
  Column,
  DataTable,
  Header,
  HeaderContext,
  HeaderGroup,
} from "./data-table.types";

/**
 * 表头分组：当前只有一行（不做列分组）。
 * 通过 getTable 拿到最终 table 实例，供 header 渲染函数使用（避免循环依赖）。
 */
export function createTableHeaderGroups<TData>(options: {
  visibleColumns: Accessor<Column<TData>[]>;
  getTable: () => DataTable<TData>;
}): () => HeaderGroup<TData>[] {
  // 表头对象按 column 身份缓存：列显隐只改变数组内容，未变化的列仍复用同一
  // Header/渲染闭包，避免 <For> 把全部表头 DOM 拆掉重建（排序按钮会丢焦点）。
  const headerCache = new WeakMap<Column<TData>, Header<TData>>();
  return createMemo(() => {
    const headers: Header<TData>[] = options.visibleColumns().map((column) => {
      const cached = headerCache.get(column);
      if (cached) return cached;
      const header: Header<TData> = {
        id: column.id,
        column,
        isPlaceholder: false,
        render: () => {
          const def = column.columnDef;
          if (typeof def.header === "function") {
            const ctx: HeaderContext<TData> = {
              column,
              table: options.getTable(),
            };
            return def.header(ctx);
          }
          return def.header ?? column.id;
        },
      };
      headerCache.set(column, header);
      return header;
    });
    return [{ id: "header", headers }];
  });
}
