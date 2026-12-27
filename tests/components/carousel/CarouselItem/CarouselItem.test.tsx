import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import type { Orientation } from "~/components/carousel/Carousel/Carousel.types";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
} from "~/components/carousel";
import { flush } from "solid-js";

/**
 * `CarouselItem` 渲染 slide 语义，并根据自身 index 与 currentIndex 决定 aria-hidden。
 */

function setup(
  options: { orientation?: Orientation; count?: number; class?: any } = {},
) {
  const count = options.count ?? 2;
  return render(() => (
    <Carousel orientation={options.orientation ?? "horizontal"}>
      <CarouselContent>
        {Array.from({ length: count }).map((_, index) => (
          <CarouselItem index={index} class={options.class}>
            {`第 ${index + 1} 张`}
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselDots />
    </Carousel>
  ));
}

function item(container: HTMLElement, index: number) {
  return container.querySelectorAll<HTMLElement>('[data-slot="carousel-item"]')[
    index
  ];
}

describe("CarouselItem - slide 语义", () => {
  it("fieldset 带 slide 角色描述与 data-slot", () => {
    const { container } = setup();

    const slide = item(container, 0);
    flush();
    expect(slide.tagName).toBe("FIELDSET");
    flush();
    expect(slide).toHaveAttribute("data-slot", "carousel-item");
    flush();
    expect(slide).toHaveAttribute("aria-roledescription", "slide");
  });

  it("按 index 生成 aria-label（从 1 开始）", () => {
    const { container } = setup({ count: 3 });

    // 非当前项被 aria-hidden，不在无障碍树里，直接断言 aria-label 属性
    flush();
    expect(item(container, 0)).toHaveAttribute("aria-label", "Slide 1");
    flush();
    expect(item(container, 1)).toHaveAttribute("aria-label", "Slide 2");
    flush();
    expect(item(container, 2)).toHaveAttribute("aria-label", "Slide 3");
  });

  it("透传原生属性并允许覆盖 aria-label", () => {
    const onClick = vi.fn();
    const { container } = render(() => (
      <Carousel>
        <CarouselContent>
          <CarouselItem
            index={0}
            id="slide-a"
            data-track="a"
            aria-label="商品详情"
            style={{ "background-color": "red" }}
            onClick={onClick}
          >
            内容
          </CarouselItem>
        </CarouselContent>
      </Carousel>
    ));
    const slide = item(container, 0);

    flush();
    expect(slide).toHaveAttribute("id", "slide-a");
    expect(slide).toHaveAttribute("data-track", "a");
    expect(slide).toHaveAttribute("aria-label", "商品详情");
    expect(slide.style.backgroundColor).toBe("red");
    fireEvent.click(slide);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("未传 index 时使用无编号的 aria-label，但不把 slide 隐藏", () => {
    render(() => (
      <Carousel>
        <CarouselContent>
          <CarouselItem>匿名</CarouselItem>
        </CarouselContent>
      </Carousel>
    ));

    const slide = screen.getByRole("group", { hidden: true });
    flush();
    expect(slide).toHaveAttribute("aria-label", "Slide");
    flush();
    expect(slide).toHaveAttribute("aria-hidden", "false");
  });
});

describe("CarouselItem - 当前项标记", () => {
  it("index 等于 currentIndex 时 aria-hidden=false，其余为 true", () => {
    const { container } = setup({ count: 3 });

    flush();

    expect(item(container, 0)).toHaveAttribute("aria-hidden", "false");
    flush();
    expect(item(container, 1)).toHaveAttribute("aria-hidden", "true");
    flush();
    expect(item(container, 2)).toHaveAttribute("aria-hidden", "true");
  });

  it("切换索引后 aria-hidden 双向更新", () => {
    const { container } = setup({ count: 2 });

    fireEvent.click(screen.getByRole("button", { name: "Go to slide 2" }));

    flush();

    expect(item(container, 0)).toHaveAttribute("aria-hidden", "true");
    flush();
    expect(item(container, 1)).toHaveAttribute("aria-hidden", "false");
  });

  it("不可见 slide 同时标记 inert，避免内部可聚焦元素被 Tab 进入", () => {
    const { container } = setup({ count: 2 });

    flush();
    expect(item(container, 0)).not.toHaveAttribute("inert");
    expect(item(container, 1)).toHaveAttribute("inert");
  });
});

describe("CarouselItem - 方向与类名", () => {
  it("水平方向使用 pl-4 而不是 pt-4", () => {
    const { container } = setup({ orientation: "horizontal" });

    flush();

    expect(item(container, 0)).toHaveClass("pl-4");
    flush();
    expect(item(container, 0)).not.toHaveClass("pt-4");
  });

  it("垂直方向使用 pt-4 而不是 pl-4", () => {
    const { container } = setup({ orientation: "vertical" });

    flush();

    expect(item(container, 0)).toHaveClass("pt-4");
    flush();
    expect(item(container, 0)).not.toHaveClass("pl-4");
  });

  it("自定义 class 与内置类名合并", () => {
    const { container } = setup({ class: "rounded-lg" });

    flush();

    expect(item(container, 0)).toHaveClass("rounded-lg", "basis-full");
  });
});
