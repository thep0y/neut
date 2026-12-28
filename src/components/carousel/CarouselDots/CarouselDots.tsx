import { For, createMemo, omit } from "solid-js";
import { cn } from "~/utils";
import { useCarouselContext } from "../Carousel";
import type { CarouselDotsProps } from "./CarouselDots.types";

export const CarouselDots = (props: CarouselDotsProps) => {
  const { currentIndex, itemCount, scrollTo, visibleCount } =
    useCarouselContext();
  const others = omit(props, "class", "aria-label", "dotLabel", "children");
  const dots = createMemo(() => {
    const count = itemCount();
    if (count === 0) return [];
    return Array.from(
      { length: Math.max(1, count - visibleCount() + 1) },
      (_, index) => index,
    );
  });

  return (
    <div
      {...others}
      role="group"
      aria-label={props["aria-label"] ?? "Slide navigation"}
      class={[cn("flex items-center justify-center gap-1.5 pt-3", props.class)]}
    >
      <For each={dots()}>
        {(i) => (
          <button
            type="button"
            aria-current={i === currentIndex() ? "true" : undefined}
            aria-label={props.dotLabel?.(i) ?? `Go to slide ${i + 1}`}
            onClick={() => scrollTo(i)}
            class={cn(
              "h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              i === currentIndex()
                ? "w-6 bg-primary"
                : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50",
            )}
          />
        )}
      </For>
    </div>
  );
};
