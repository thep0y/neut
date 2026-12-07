import { Show, createEffect, createSignal } from "solid-js";
import { Check } from "@lucide/solid";
import { cn, dataBoolean } from "~/utils";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { JSX } from "@solidjs/web";

export function ComboboxItem<T = unknown>(props: {
  value: T;
  children?: JSX.Element;
  class?: string;
  disabled?: boolean;
}) {
  const ctx = useComboboxContext<T>("ComboboxItem");
  const selected = () => ctx.isItemSelected(props.value);
  const active = () => ctx.isItemActive(props.value);
  const [hovered, setHovered] = createSignal(false);

  // 禁用项注册到 context 的禁用集合；value 或 disabled 变化时重新登记，
  // 由 effect 返回的注销函数清掉旧值。
  createEffect(
    () => ({ value: props.value, disabled: !!props.disabled }),
    ({ value, disabled }) => {
      ctx.retainOptionId(value);
      const unregister = disabled ? ctx.registerItemDisabled(value) : undefined;
      return () => {
        unregister?.();
        ctx.releaseOptionId(value);
      };
    },
  );

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 选项的键盘由输入框统一处理（aria-activedescendant），选项自身不持有焦点
    <div
      id={ctx.optionId(props.value)}
      data-slot="combobox-item"
      role="option"
      tabindex={-1}
      aria-selected={dataBoolean(selected())}
      data-highlighted={active() || hovered() ? "" : undefined}
      class={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-md py-1 pr-8 pl-1.5 text-sm outline-none select-none",
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground",
        props.disabled && "pointer-events-none opacity-50",
        props.class,
      )}
      onMouseEnter={() => {
        setHovered(true);
        const index = ctx.getItemIndex(props.value);
        if (index !== undefined) ctx.setActiveIndex(index);
      }}
      onMouseLeave={() => setHovered(false)}
      onClick={(event) => {
        if (!props.disabled) ctx.selectItem(props.value, event);
      }}
    >
      {props.children}
      <Show when={selected()}>
        <Check class="pointer-events-none absolute right-2 size-4" />
      </Show>
    </div>
  );
}
