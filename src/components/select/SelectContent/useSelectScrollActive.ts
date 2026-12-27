import { createEffect, type Accessor } from "solid-js";
import type { useSelectContext } from "../Select/Select.context";

/**
 * 高亮项变化时只调整列表自身 scrollTop；scrollIntoView 会连带滚动页面。
 * 独立成 hook，避免 SelectContent 同时承担定位、键盘、滚动三套职责。
 */
export function useSelectScrollActive(
  ctx: ReturnType<typeof useSelectContext>,
  content: Accessor<HTMLElement | undefined>,
) {
  createEffect(
    () => ({ active: ctx.activeValue(), el: content() }),
    ({ active, el }) => {
      if (active === undefined || !el) return;
      const option = el.querySelector<HTMLElement>(
        `[data-value="${CSS.escape(String(active))}"]`,
      );
      if (!option) return;

      const top = option.offsetTop;
      const bottom = top + option.offsetHeight;
      const viewTop = el.scrollTop;
      const viewBottom = viewTop + el.clientHeight;
      if (top < viewTop) {
        el.scrollTop = top;
      } else if (bottom > viewBottom) {
        el.scrollTop = bottom - el.clientHeight;
      }
    },
  );
}
