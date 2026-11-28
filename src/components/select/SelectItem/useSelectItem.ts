import { createEffect } from "solid-js";
import { useSelectContext } from "../Select/Select.context";
import type { SelectItemProps } from "./SelectItem.types";
import type { SelectOptionValue } from "../Select/Select.types";

export interface UseSelectItemResult {
  ctx: ReturnType<typeof useSelectContext>;
  label: () => string;
  isSelected: () => boolean;
  isActive: () => boolean;
  select: () => void;
  onMouseEnter: () => void;
}

export function useSelectItem<T extends SelectOptionValue = SelectOptionValue>(
  props: () => SelectItemProps<T>,
): UseSelectItemResult {
  const ctx = useSelectContext("SelectItem");

  const label = () => {
    const p = props();
    if (p.label) return p.label;
    return typeof p.children === "string" ? p.children : String(p.value);
  };

  // 注册项会进入 store；label/disabled 是响应式的，props 变化后必须
  // 重新登记，否则 SelectValue 与键盘导航会一直读旧快照。
  // compute 只收集快照，注册（写 store）放在 effect 阶段，并由返回的
  // 注销函数在同一次变更/卸载时清掉旧登记。
  createEffect(
    () => {
      const p = props();
      return { value: p.value, label: label(), disabled: p.disabled };
    },
    (item) => ctx.registerItem(item),
  );

  // 这两个值只在 JSX 里读取（本身就在跟踪作用域内），不必各建一个 memo：
  // 年份下拉一次挂载 200+ 个选项，每个选项少两个响应式节点能明显降低开合成本。
  const isSelected = () => ctx.value() === props().value;
  const isActive = () => ctx.activeValue() === props().value;

  const select = () => {
    if (props().disabled) return;
    ctx.selectValue(props().value);
  };

  const onMouseEnter = () => {
    if (!props().disabled) ctx.setActiveValue(props().value);
  };

  return { ctx, label, isSelected, isActive, select, onMouseEnter };
}
