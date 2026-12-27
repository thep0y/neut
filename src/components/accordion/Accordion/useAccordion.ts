interface UseAccordionOptions {
  /** 首尾是否循环 */
  loopFocus: () => boolean;
  /** 布局方向：horizontal 用左右键，vertical 用上下键 */
  orientation: () => "horizontal" | "vertical";
}

export const useAccordion = (options: UseAccordionOptions) => {
  // 键盘无障碍导航
  const handleKeyDown = (e: KeyboardEvent) => {
    const horizontal = options.orientation() === "horizontal";
    const rtl =
      horizontal &&
      getComputedStyle(e.currentTarget as Element).direction === "rtl";
    const previousKey = horizontal
      ? rtl
        ? "ArrowRight"
        : "ArrowLeft"
      : "ArrowUp";
    const nextKey = horizontal
      ? rtl
        ? "ArrowLeft"
        : "ArrowRight"
      : "ArrowDown";
    const navigationKeys = [previousKey, nextKey, "Home", "End"];
    if (!navigationKeys.includes(e.key)) return;

    // 确保当前焦点是在一个 Accordion Trigger 上
    const activeEl = document.activeElement as HTMLElement;
    if (!activeEl || activeEl.getAttribute("data-accordion-trigger") === null)
      return;

    e.preventDefault(); // 阻止页面的默认滚动

    const container = e.currentTarget as HTMLElement;
    // 获取当前 Accordion 下所有未被禁用的 Trigger
    const triggers = Array.from(
      container.querySelectorAll(
        '[data-accordion-trigger]:not([disabled]):not([aria-disabled="true"])',
      ),
    ) as HTMLElement[];

    const currentIndex = triggers.indexOf(activeEl);
    if (currentIndex === -1) return;

    let nextIndex = currentIndex;
    const loopFocus = options.loopFocus();

    switch (e.key) {
      case nextKey:
        nextIndex =
          currentIndex === triggers.length - 1
            ? loopFocus
              ? 0
              : currentIndex
            : currentIndex + 1;
        break;
      case previousKey:
        nextIndex =
          currentIndex === 0
            ? loopFocus
              ? triggers.length - 1
              : currentIndex
            : currentIndex - 1;
        break;
      case "Home":
        nextIndex = 0; // 跳到第一个
        break;
      case "End":
        nextIndex = triggers.length - 1; // 跳到最后一个
        break;
    }

    // 聚焦到下一个元素
    triggers[nextIndex]?.focus();
  };

  return { handleKeyDown };
};
