import { For, createMemo } from "solid-js";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { JSX } from "@solidjs/web";

// biome-ignore lint/suspicious/noExplicitAny: 默认 any 保留既有调用方 DX；显式传 T 或由 items 推断时可获得类型
export function ComboboxCollection<T = any>(props: {
  items?: T[];
  children?: JSX.Element | ((item: T, index: number) => JSX.Element);
}) {
  const ctx = useComboboxContext<T>("ComboboxCollection");
  const items = createMemo(() => props.items ?? ctx.items());
  const filtered = createMemo(() => {
    const query = ctx.filterValue().toLowerCase().trim();
    if (!query) return items();
    return items().filter((item) =>
      ctx.itemToStringValue(item).toLowerCase().includes(query),
    );
  });
  return (
    <For each={filtered()}>
      {(item, index) => (
        <>
          {typeof props.children === "function"
            ? props.children(item, index())
            : props.children}
        </>
      )}
    </For>
  );
}
