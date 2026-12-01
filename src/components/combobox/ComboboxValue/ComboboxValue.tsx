import { children, createMemo } from "solid-js";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { JSX } from "@solidjs/web";

export function ComboboxValue<T = unknown>(props: {
  placeholder?: string;
  children?: JSX.Element | ((values: T[]) => JSX.Element);
}): JSX.Element {
  const ctx = useComboboxContext<T>("ComboboxValue");
  const selected = createMemo(() => {
    const current = ctx.value();
    if (current == null) return [] as T[];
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
