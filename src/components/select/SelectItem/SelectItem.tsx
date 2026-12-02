import { Show, omit } from "solid-js";
import { useSelectItem } from "./useSelectItem";
import type { SelectItemProps } from "./SelectItem.types";
import { clsx, createRefEffect, dataBoolean } from "~/utils";
import { Check } from "@lucide/solid";

export function SelectItem(props: SelectItemProps) {
  const { isSelected, isActive, select, onMouseEnter } = useSelectItem(
    () => props,
  );

  // 不用 memo：选项一次挂载后很少更新，省掉每个选项一个响应式节点
  // （年份下拉一次会挂载 200+ 个选项）。
  const rest = () => ({
    ...omit(props, "value", "label", "disabled", "class", "children"),
  });

  // click/mouseenter 走 addEventListener（不是 JSX onClick），和 SelectTrigger
  // 是同一套约定，不占用 onXxx prop 名，调用方自己传的 onClick 不会被覆盖。
  const attachListeners = (el: Element) => {
    const handleClick = () => select();
    const handleMouseEnter = () => onMouseEnter();
    el.addEventListener("click", handleClick);
    el.addEventListener("mouseenter", handleMouseEnter);
    return () => {
      el.removeEventListener("click", handleClick);
      el.removeEventListener("mouseenter", handleMouseEnter);
    };
  };

  return (
    <div
      ref={createRefEffect(attachListeners)}
      role="option"
      tabindex={isSelected() && !props.disabled ? 0 : -1}
      data-value={String(props.value)}
      aria-selected={dataBoolean(isSelected())}
      aria-disabled={
        props.disabled === undefined
          ? undefined
          : props.disabled
            ? "true"
            : "false"
      }
      class={clsx(
        "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-6 text-sm outline-none",
        isActive() && "bg-neutral-100 dark:bg-neutral-800",
        props.disabled && "pointer-events-none opacity-50",
        props.class,
      )}
      {...rest()}
    >
      {props.children ?? props.label ?? props.value}
      <span class="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
        <Show when={isSelected()}>
          <Check size={14} />
        </Show>
      </span>
    </div>
  );
}
