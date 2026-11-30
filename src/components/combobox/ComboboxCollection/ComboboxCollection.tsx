import { For, createMemo } from "solid-js";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { JSX } from "@solidjs/web";

export function ComboboxCollection(props: {
  // biome-ignore lint/suspicious/noExplicitAny: 子组件不感知 Combobox 泛型 T；unknown 会让使用方的 render-prop 参数失去推断（被迫逐处断言）。登记为待上下文泛型化后收敛
  items?: any[];
  // biome-ignore lint/suspicious/noExplicitAny: 子组件不感知 Combobox 泛型 T；unknown 会让使用方的 render-prop 参数失去推断（被迫逐处断言）。登记为待上下文泛型化后收敛
  children?: JSX.Element | ((item: any, index: number) => JSX.Element);
}) {
  const ctx = useComboboxContext("ComboboxCollection");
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
