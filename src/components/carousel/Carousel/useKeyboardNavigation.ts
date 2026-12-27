import { type Accessor, createEffect } from "solid-js";
import type { Orientation } from "./Carousel.types";

interface KeyboardNavigationOptions {
  /** 根元素 accessor：必须响应式，否则 ref 回调赋值后监听器不会补挂 */
  ref: Accessor<HTMLElement | undefined>;
  orientation: Accessor<Orientation>;
  scrollPrev: () => void;
  scrollNext: () => void;
  /** Home / End 跳到第一张 / 最后一张 */
  scrollToStart: () => void;
  scrollToEnd: () => void;
}

export function useKeyboardNavigation(options: KeyboardNavigationOptions) {
  const { orientation, scrollPrev, scrollNext } = options;

  const isEditableTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    return (
      target.isContentEditable ||
      target.closest("input, textarea, select, [contenteditable=true]") !== null
    );
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // 轮播内的输入框/可编辑区域自己处理方向键与 Home/End，不能当成翻页。
    if (e.defaultPrevented || isEditableTarget(e.target)) return;
    const isH = orientation() === "horizontal";
    const rtl =
      isH &&
      getComputedStyle(e.currentTarget as HTMLElement).direction === "rtl";
    const prevKey = rtl ? "ArrowRight" : "ArrowLeft";
    const nextKey = rtl ? "ArrowLeft" : "ArrowRight";
    if ((isH && e.key === prevKey) || (!isH && e.key === "ArrowUp")) {
      e.preventDefault();
      scrollPrev();
    } else if ((isH && e.key === nextKey) || (!isH && e.key === "ArrowDown")) {
      e.preventDefault();
      scrollNext();
    } else if (e.key === "Home") {
      e.preventDefault();
      options.scrollToStart();
    } else if (e.key === "End") {
      e.preventDefault();
      options.scrollToEnd();
    }
  };

  createEffect(
    () => options.ref(),
    (element) => {
      if (!element) return;
      element.addEventListener("keydown", handleKeyDown);
      return () => element.removeEventListener("keydown", handleKeyDown);
    },
  );
}
