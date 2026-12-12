import { createEffect, onSettled } from "solid-js";
import { useSelectContext } from "../Select/Select.context";
import type { SelectItemProps } from "./SelectItem.types";
import type { SelectOptionValue } from "../Select/Select.types";

export interface UseSelectItemResult {
  ctx: ReturnType<typeof useSelectContext>;
  label: () => string;
  isSelected: () => boolean;
  isActive: () => boolean;
  select: (event?: Event) => void;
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

  // 注册项会进入 store；label/disabled 是响应式的，props 变化后要更新，
  // 否则 SelectValue 与键盘导航会一直读旧快照。
  // 更新走 ctx.upsertItem 的"就地写叶子"，不 remove+push —— 后者会替换 store
  // 容器，等价字段的新对象会让所有读取者重跑（IMMUTABLE_UPDATE_IN_STORE）。
  // 只有 value 真的变化时才注销旧项、登记新项；卸载由 onSettled 统一注销。
  let registeredValue: SelectOptionValue | undefined;
  createEffect(
    () => {
      const p = props();
      return { value: p.value, label: label(), disabled: p.disabled };
    },
    (item) => {
      if (registeredValue !== undefined && registeredValue !== item.value) {
        ctx.unregisterItem(registeredValue);
      }
      ctx.upsertItem(item);
      registeredValue = item.value;
    },
  );
  onSettled(() => () => {
    if (registeredValue !== undefined) ctx.unregisterItem(registeredValue);
  });

  // 这两个值只在 JSX 里读取（本身就在跟踪作用域内），不必各建一个 memo：
  // 年份下拉一次挂载 200+ 个选项，每个选项少两个响应式节点能明显降低开合成本。
  const isSelected = () => ctx.isSelected(props().value);
  const isActive = () => ctx.isActive(props().value);

  const select = (event?: Event) => {
    if (ctx.disabled() || props().disabled) return;
    ctx.selectValue(props().value, event);
  };

  const onMouseEnter = () => {
    if (!ctx.disabled() && !props().disabled) {
      ctx.setActiveValue(props().value);
    }
  };

  return { ctx, label, isSelected, isActive, select, onMouseEnter };
}
