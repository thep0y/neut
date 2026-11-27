import { createSignal, omit, createMemo, untrack } from "solid-js";
import { clsx } from "~/utils";
import { CarouselContext } from "./Carousel.context";
import type { CarouselProps } from "./Carousel.types";
import { useAutoPlay } from "./useAutoPlay";
import { useCarousel } from "./useCarousel";
import { useKeyboardNavigation } from "./useKeyboardNavigation";
import classes from "./Carousel.styles";

export const Carousel = (props: CarouselProps) => {
  const rest = createMemo(() => ({
    ...omit(
      props,
      "class",
      "aria-label",
      "loop",
      "orientation",
      "autoPlay",
      "autoPlayInterval",
      "children",
    ),
  }));

  const state = useCarousel(props);
  // 必须是 signal：ref 回调在挂载时才赋值，若按值传出去，
  // 键盘监听会拿到 undefined 且永不补挂（键盘导航曾因此完全失效）
  const [rootRef, setRootRef] = createSignal<HTMLElement | undefined>();

  // autoPlay 是挂载期配置（Solid 1 时代同样只读一次）：untrack 明确这是
  // 一次性快照，避免在组件 body 顶层直接读响应式 props。
  useAutoPlay(
    untrack(() => props.autoPlay ?? false),
    untrack(() => props.autoPlayInterval ?? 3000),
    state.scrollNext,
  );

  useKeyboardNavigation({
    ref: rootRef,
    orientation: state.orientation,
    scrollPrev: state.scrollPrev,
    scrollNext: state.scrollNext,
    scrollToStart: () => state.scrollTo(0),
    scrollToEnd: () => state.scrollTo(Math.max(state.itemCount() - 1, 0)),
  });

  return (
    <CarouselContext value={state}>
      <section
        ref={(el) => setRootRef(el)}
        data-slot="carousel"
        aria-label={props["aria-label"] ?? "Carousel"}
        aria-roledescription="carousel"
        class={clsx(classes, props.class)}
        {...rest()}
      >
        {props.children}
      </section>
    </CarouselContext>
  );
};
