import { createMemo, onSettled } from "solid-js";
import { useSelectContext } from "../Select/Select.context";
import type { SelectValueProps } from "./SelectValue.types";
import { clsx } from "~/utils";

export function SelectValue(props: SelectValueProps) {
  const ctx = useSelectContext("SelectValue");

  const label = createMemo(() => {
    const v = ctx.value();
    if (v === undefined || v === null) return undefined;
    return ctx.labelOf(v as never);
  });

  // role="combobox" 不允许从内容取名（axe button-name），
  // 因此把 value 元素登记成 trigger 的 aria-labelledby 目标。
  onSettled(() => {
    ctx.setValueMounted(true);
    return () => ctx.setValueMounted(false);
  });

  return (
    <span
      id={ctx.valueId}
      data-slot="select-value"
      class={clsx(!label() && "text-neutral-500", props.class)}
    >
      {label() ?? props.placeholder ?? ""}
    </span>
  );
}
