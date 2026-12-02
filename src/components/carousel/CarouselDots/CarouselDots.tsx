import { For, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { useCarouselContext } from "../Carousel";
import type { CarouselDotsProps } from "./CarouselDots.types";

export const CarouselDots = (props: CarouselDotsProps) => {
  const { currentIndex, itemCount, scrollTo } = useCarouselContext();
  const dots = createMemo(() =>
    Array.from({ length: itemCount() }, (_, index) => index),
  );

  return (
    <div
      role="group"
      aria-label={props["aria-label"] ?? "Slide navigation"}
      class={[
        clsx("flex items-center justify-center gap-1.5 pt-3", props.class),
      ]}
    >
      <For each={dots()}>
        {(i) => (
          <button
            type="button"
            aria-current={i === currentIndex() ? "true" : undefined}
            aria-label={props.dotLabel?.(i) ?? `Go to slide ${i + 1}`}
            onClick={() => scrollTo(i)}
            class={clsx(
              "h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2",
              i === currentIndex()
                ? "w-6 bg-neutral-900"
                : "w-2 bg-neutral-300 hover:bg-neutral-400",
            )}
          />
        )}
      </For>
    </div>
  );
};
