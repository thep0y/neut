import { createSignal } from "solid-js";
import type { CarouselOptions } from "./Carousel.types";

export function useCarousel(opts: CarouselOptions) {
  const [rawIndex, setRawIndex] = createSignal(0);
  const [itemCount, setItemCount] = createSignal(0);
  const [itemSize, setItemSize] = createSignal(0);
  const [viewportSize, setViewportSize] = createSignal(0);

  const loop = () => opts.loop ?? false;
  const orientation = () => opts.orientation ?? "horizontal";

  /** 显示索引用派生访问器收敛：item 数量减少或可见数变化后自动回到合法范围。 */
  const currentIndex = () => {
    const count = itemCount();
    if (count === 0) return 0;
    if (loop()) {
      const positions = Math.max(1, count - visibleCount() + 1);
      return ((rawIndex() % positions) + positions) % positions;
    }
    return Math.max(0, Math.min(rawIndex(), count - visibleCount()));
  };

  /**
   * 视口内能完整显示的 item 数量。
   * 用 floor 而不是 round：部分露出的 item 不能被当成完整可见，否则会把
   * 被裁切的尾部判成已显示而提前禁用翻页。未测量时保守回退到 1。
   */
  const visibleCount = () => {
    const iSize = itemSize();
    if (iSize <= 0) return 1;
    return Math.max(1, Math.floor(viewportSize() / iSize));
  };

  const canScrollPrev = () => loop() || currentIndex() > 0;

  const canScrollNext = () =>
    loop() || currentIndex() + visibleCount() < itemCount();

  const scrollTo = (index: number) => {
    const count = itemCount();
    if (count === 0) return;
    if (loop()) {
      // 循环时只在“合法起始位置”之间环绕，避免滚到末尾后露出一屏空白。
      const positions = Math.max(1, count - visibleCount() + 1);
      setRawIndex(((index % positions) + positions) % positions);
    } else {
      const maxStart = Math.max(0, count - visibleCount());
      setRawIndex(Math.max(0, Math.min(index, maxStart)));
    }
  };

  const scrollPrev = () => scrollTo(currentIndex() - 1);
  const scrollNext = () => scrollTo(currentIndex() + 1);

  // 函数式 setter 会合并同一 tick 内的连续注册/注销，不需要影子计数器。
  const registerItem = () => {
    setItemCount((count) => count + 1);
    let disposed = false;
    return () => {
      if (disposed) return;
      disposed = true;
      setItemCount((count) => Math.max(0, count - 1));
    };
  };

  return {
    currentIndex,
    itemCount,
    itemSize,
    setItemSize,
    viewportSize,
    setViewportSize,
    orientation,
    loop,
    visibleCount,
    canScrollPrev,
    canScrollNext,
    scrollPrev,
    scrollNext,
    scrollTo,
    registerItem,
  };
}
