import { children, createMemo } from "solid-js";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { JSX } from "@solidjs/web";

export function ComboboxValue(props: {
  placeholder?: string;
  // biome-ignore lint/suspicious/noExplicitAny: 子组件不感知 Combobox 泛型 T；unknown 会让使用方的 render-prop 参数失去推断（被迫逐处断言）。登记为待上下文泛型化后收敛
  children?: JSX.Element | ((values: any[]) => JSX.Element);
}): JSX.Element {
  const ctx = useComboboxContext("ComboboxValue");
  const selected = createMemo(() => {
    const current = ctx.value();
    // biome-ignore lint/suspicious/noExplicitAny: 子组件不感知 Combobox 泛型 T；unknown 会让使用方的 render-prop 参数失去推断（被迫逐处断言）。登记为待上下文泛型化后收敛
    if (current == null) return [] as any[];
    return Array.isArray(current) ? current : [current];
  });

  const render = children(() => {
    if (typeof props.children === "function") return props.children(selected());
    if (selected().length > 0) {
      return selected()
        .map((item) => ctx.itemToStringValue(item))
        .join(", ") as unknown as JSX.Element;
    }
    return (props.placeholder ?? "") as unknown as JSX.Element;
  });

  return <>{render()}</>;
}
