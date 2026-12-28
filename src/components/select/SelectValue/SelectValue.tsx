import { createEffect, createMemo, onCleanup } from "solid-js";
import { useSelectContext } from "../Select/Select.context";
import type { SelectValueProps } from "./SelectValue.types";
import { cn } from "~/utils";

export function SelectValue(props: SelectValueProps) {
  const ctx = useSelectContext("SelectValue");

  const label = createMemo(() => {
    const v = ctx.value();
    if (v === undefined || v === null) return undefined;
    return ctx.labelOf(v as never);
  });

  // role="combobox" 不能从空内容取名；只有真正渲染出可读文本时才登记 value 元素。
  const hasText = () => (label() ?? props.placeholder ?? "") !== "";
  createEffect(
    () => hasText(),
    (hasText) => {
      ctx.setValueMounted(hasText);
    },
  );
  onCleanup(() => ctx.setValueMounted(false));

  return (
    <span
      id={ctx.valueId}
      data-slot="select-value"
      class={cn(!label() && "text-muted-foreground", props.class)}
    >
      {label() ?? props.placeholder ?? ""}
    </span>
  );
}
