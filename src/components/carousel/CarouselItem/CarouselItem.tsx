import { onSettled, omit } from "solid-js";
import { cn, dataBoolean } from "~/utils";
import { useCarouselContext } from "../Carousel";
import type { CarouselItemProps } from "./CarouselItem.types";

export const CarouselItem = (props: CarouselItemProps) => {
  const { currentIndex, registerItem, orientation, visibleCount } =
    useCarouselContext();
  const others = omit(props, "index", "class", "children", "aria-label");

  // 把 slide 注册进上下文（顺序即挂载顺序），返回的注销函数交给 onSettled 管理。
  onSettled(() => registerItem());

  /**
   * 未传 index 时无法判断哪一张可见，宁可不隐藏，也不能把所有 slide
   * 都标成 aria-hidden（docs 示例就是不带 index 的写法）。
   */
  const isVisible = () => {
    if (props.index === undefined) return true;
    const start = currentIndex();
    return props.index >= start && props.index < start + visibleCount();
  };

  const label = () => {
    if (props["aria-label"] !== undefined) return props["aria-label"];
    return props.index !== undefined ? `Slide ${props.index + 1}` : "Slide";
  };

  return (
    <fieldset
      {...others}
      aria-roledescription="slide"
      data-slot="carousel-item"
      aria-label={label()}
      aria-hidden={dataBoolean(!isVisible())}
      inert={!isVisible()}
      class={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        orientation() === "horizontal" ? "pl-4" : "pt-4",
        props.class,
      )}
    >
      {props.children}
    </fieldset>
  );
};
