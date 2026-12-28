import { Show, omit } from "solid-js";
import { useSelectItem } from "./useSelectItem";
import type { SelectItemProps } from "./SelectItem.types";
import { callEventHandler, cn, createRefEffect, dataBoolean } from "~/utils";
import { Check } from "@lucide/solid";

export function SelectItem(props: SelectItemProps) {
  const { ctx, isSelected, isActive, select, onMouseEnter } = useSelectItem(
    () => props,
  );

  // 不用 memo：选项一次挂载后很少更新，省掉每个选项一个响应式节点
  // （年份下拉一次会挂载 200+ 个选项）。
  const rest = () => ({
    ...omit(
      props,
      "value",
      "label",
      "disabled",
      "class",
      "children",
      "id",
      "onClick",
    ),
  });

  // click/mouseenter 走 addEventListener（不是 JSX onClick），和 SelectTrigger
  // 是同一套约定，不占用 onXxx prop 名，调用方自己传的 onClick 不会被覆盖。
  const attachListeners = (el: Element) => {
    const handleMouseEnter = () => onMouseEnter();
    el.addEventListener("mouseenter", handleMouseEnter);
    return () => el.removeEventListener("mouseenter", handleMouseEnter);
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 选项键盘由 SelectContent 统一处理（aria-activedescendant），条目自身不持有焦点
    <div
      ref={createRefEffect(attachListeners)}
      id={ctx.optionId(props.value)}
      role="option"
      tabindex={-1}
      data-value={String(props.value)}
      data-highlighted={isActive() ? "" : undefined}
      aria-selected={dataBoolean(isSelected())}
      aria-disabled={
        props.disabled === undefined
          ? undefined
          : props.disabled
            ? "true"
            : "false"
      }
      class={cn(
        "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-6 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground",
        props.disabled && "pointer-events-none opacity-50",
        props.class,
      )}
      {...rest()}
      onClick={(event: MouseEvent) => {
        callEventHandler(props.onClick, event);
        if (event.defaultPrevented || props.disabled) return;
        select(event);
      }}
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
