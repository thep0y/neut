import { createEffect, createMemo, onSettled } from "solid-js";
import { createTypeahead } from "~/utils/typeahead";
import type { useSelectContext } from "../Select/Select.context";

/**
 * SelectContent 的键盘导航与 typeahead。
 *
 * 单独成 hook 是因为它只依赖 ctx 的 items/activeValue/open，和渲染/定位无关；
 * 放回组件会让 SelectContent 同时承担定位、滚动、键盘三套职责。
 */
export function useSelectKeyboard(ctx: ReturnType<typeof useSelectContext>) {
  const enabledItems = createMemo(() => ctx.items.filter((it) => !it.disabled));

  const typeahead = createTypeahead({
    candidates: () =>
      enabledItems().map((item, index) => ({
        id: String(index),
        label: item.label,
      })),
    activeId: () => {
      const index = enabledItems().findIndex(
        (item) => item.value === ctx.activeValue(),
      );
      return index === -1 ? undefined : String(index);
    },
    onMatch: (id) => {
      ctx.setActiveValue(enabledItems()[Number(id)].value);
    },
  });
  onSettled(() => typeahead.dispose);
  createEffect(
    () => ctx.open(),
    (open) => {
      if (!open) typeahead.reset();
    },
  );

  const moveActive = (dir: 1 | -1) => {
    const list = enabledItems();
    if (list.length === 0) return;
    const currentIndex = list.findIndex((it) => it.value === ctx.activeValue());
    // 没有高亮时 ArrowDown 从第一项开始，ArrowUp 从最后一项开始；
    // 直接用 -1 + (-1) 会得到 len-2，跳过最后一项。
    const nextIndex =
      currentIndex === -1
        ? dir === 1
          ? 0
          : list.length - 1
        : (currentIndex + dir + list.length) % list.length;
    ctx.setActiveValue(list[nextIndex].value);
  };

  const moveActiveTo = (index: number) => {
    const list = enabledItems();
    if (list.length === 0) return;
    const clamped = Math.max(0, Math.min(index, list.length - 1));
    ctx.setActiveValue(list[clamped].value);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        e.preventDefault();
        moveActiveTo(0);
        break;
      case "End":
        e.preventDefault();
        moveActiveTo(enabledItems().length - 1);
        break;
      case "PageDown":
        e.preventDefault();
        moveActiveTo(
          enabledItems().findIndex((item) => item.value === ctx.activeValue()) +
            10,
        );
        break;
      case "PageUp":
        e.preventDefault();
        moveActiveTo(
          enabledItems().findIndex((item) => item.value === ctx.activeValue()) -
            10,
        );
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (
          ctx.activeValue() !== undefined &&
          enabledItems().some((it) => it.value === ctx.activeValue())
        ) {
          ctx.selectValue(ctx.activeValue()!, e);
        }
        break;
      case "Tab":
        ctx.setOpen(false, "tab-key", e);
        break;
      default:
        // 可打印字符：typeahead 跳转（忽略带修饰键的组合键与输入法组合）。
        if (
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !e.isComposing
        ) {
          e.preventDefault();
          typeahead.handle(e.key);
        }
    }
  };

  return { onKeyDown };
}
