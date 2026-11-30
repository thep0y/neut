import { For, createEffect, createMemo, createSignal } from "solid-js";
import { clsx } from "~/utils";
import { ScrollArrows } from "~/components/scroll-arrows";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { JSX } from "@solidjs/web";

export function ComboboxList(props: {
  // biome-ignore lint/suspicious/noExplicitAny: 子组件不感知 Combobox 泛型 T；unknown 会让使用方的 render-prop 参数失去推断（被迫逐处断言）。登记为待上下文泛型化后收敛
  children?: JSX.Element | ((item: any, index: number) => JSX.Element);
  class?: string;
}) {
  const ctx = useComboboxContext("ComboboxList");
  const [listElement, setListElement] = createSignal<HTMLElement>();
  const listItems = createMemo(() =>
    ctx.isGrouped() ? ctx.items() : ctx.filteredItems(),
  );

  // 高亮项可能滚出可视区；列表自己负责把当前项带入视野。
  createEffect(
    () => ({ index: ctx.activeIndex(), list: listElement() }),
    ({ index, list }) => {
      if (index < 0 || !list) return;
      const option =
        list.querySelectorAll<HTMLElement>('[role="option"]')[index];
      option?.scrollIntoView?.({ block: "nearest" });
    },
  );

  return (
    // 外层只做相对定位，供滚动箭头贴住列表上下沿；自身不滚动
    <div class="relative">
      <div
        ref={setListElement}
        id={ctx.listId}
        data-slot="combobox-list"
        class={clsx(
          "max-h-72 overflow-y-auto overscroll-contain p-1",
          "no-scrollbar [&::-webkit-scrollbar]:hidden",
          props.class,
        )}
        role="listbox"
      >
        <For each={listItems()}>
          {(item, index) => (
            <>
              {typeof props.children === "function"
                ? props.children(item, index())
                : props.children}
            </>
          )}
        </For>
      </div>
      <ScrollArrows target={listElement} />
    </div>
  );
}
