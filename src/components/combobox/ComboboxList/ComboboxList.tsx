import { For, createEffect, createMemo, createSignal } from "solid-js";
import { cn } from "~/utils";
import { ScrollArrows } from "~/components/scroll-arrows";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { JSX } from "@solidjs/web";
// biome-ignore lint/suspicious/noExplicitAny: 默认 any 保留既有调用方 DX；显式传 T 时 render-prop 参数可获得类型
export function ComboboxList<T = any>(props: {
  children?: JSX.Element | ((item: T, index: number) => JSX.Element);
  class?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  const ctx = useComboboxContext<T>("ComboboxList");
  const [listElement, setListElement] = createSignal<HTMLElement>();
  const listItems = createMemo(() =>
    ctx.isGrouped() ? listGroups() : ctx.filteredItems(),
  );
  // 高亮项可能滚出可视区；列表自己负责把当前项带入视野。
  createEffect(
    () => ({ index: ctx.activeIndex(), list: listElement() }),
    ({ index, list }) => {
      if (index < 0 || !list) return;
      const option =
        list.querySelectorAll<HTMLElement>('[role="option"]')[index];
      if (!option) return;
      // 只滚列表自身，避免 scrollIntoView 连带滚动页面。
      const top = option.offsetTop - list.offsetTop;
      const bottom = top + option.offsetHeight;
      const viewTop = list.scrollTop;
      const viewBottom = viewTop + list.clientHeight;
      if (top < viewTop) list.scrollTop = top;
      else if (bottom > viewBottom) list.scrollTop = bottom - list.clientHeight;
    },
  );

  function listGroups(): T[] {
    const query = ctx.filterValue().toLowerCase().trim();
    if (!query) return ctx.items();
    return ctx.items().filter((group) => {
      const groupItems = (group as { items?: T[] }).items;
      if (!Array.isArray(groupItems)) return false;
      return groupItems.some((item) =>
        ctx.itemToStringValue(item).toLowerCase().includes(query),
      );
    });
  }

  return (
    // 外层只做相对定位，供滚动箭头贴住列表上下沿；自身不滚动
    <div class="relative">
      <div
        ref={setListElement}
        id={ctx.listId}
        data-slot="combobox-list"
        class={cn(
          "max-h-72 overflow-y-auto overscroll-contain p-1",
          "no-scrollbar [&::-webkit-scrollbar]:hidden",
          props.class,
        )}
        role="listbox"
        aria-label={props["aria-label"]}
        aria-labelledby={props["aria-labelledby"]}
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
