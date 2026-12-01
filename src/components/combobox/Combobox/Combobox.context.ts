import { createRequiredContext } from "~/utils/context";
import type { ComboboxContextValue } from "./Combobox.types";

const { Context: ComboboxContext, use: useRequiredComboboxContext } =
  createRequiredContext<ComboboxContextValue>("Combobox");

/**
 * Combobox 是泛型组件，但 Context 本身只能存擦除后的值；这里把泛型交还给
 * 调用方（ComboboxItem<T>），避免子组件为了访问 value 退化成 any。
 */
export function useComboboxContext<T = unknown>(
  component: string,
): ComboboxContextValue<T> {
  return useRequiredComboboxContext(component) as ComboboxContextValue<T>;
}

export { ComboboxContext };
