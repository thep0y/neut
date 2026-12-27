import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
} from "~/components/carousel";
import { flush } from "solid-js";

/** `CarouselDots`：按 itemCount 生成 tab，点击跳转，当前项用 aria-current 表达 */

function setup(options: { count?: number; class?: any } = {}) {
  const count = options.count ?? 3;
  return render(() => (
    <Carousel>
      <CarouselContent>
        {Array.from({ length: count }).map((_, index) => (
          <CarouselItem index={index}>{`第 ${index + 1} 张`}</CarouselItem>
        ))}
      </CarouselContent>
      <CarouselDots class={options.class} />
    </Carousel>
  ));
}

const selected = () =>
  screen
    .getAllByRole("button", { name: /^Go to slide/ })
    .map((tab) =>
      tab.getAttribute("aria-current") === "true" ? "true" : "false",
    );

describe("CarouselDots - 渲染", () => {
  it("渲染 group，每个 item 一个按钮并带编号 aria-label", () => {
    setup({ count: 3 });

    flush();

    expect(
      screen.getByRole("group", { name: "Slide navigation" }),
    ).toBeInTheDocument();
    flush();
    expect(
      screen.getAllByRole("button", { name: /^Go to slide/ }),
    ).toHaveLength(3);
    flush();
    expect(
      screen.getByRole("button", { name: "Go to slide 2" }),
    ).toBeInTheDocument();
    flush();
    expect(
      screen.getByRole("button", { name: "Go to slide 3" }),
    ).toBeInTheDocument();
  });

  it("没有 item 时不渲染任何 tab", () => {
    setup({ count: 0 });

    flush();

    expect(
      screen.queryAllByRole("button", { name: /^Go to slide/ }),
    ).toHaveLength(0);
  });

  it("自定义 class 追加到内置类名之后", () => {
    setup({ count: 1, class: "gap-4" });

    const tablist = screen.getByRole("group", { name: "Slide navigation" });
    flush();
    expect(tablist).toHaveClass(
      "flex",
      "items-center",
      "justify-center",
      "gap-4",
    );
  });

  it("透传未消费的原生属性与事件", () => {
    const onClick = vi.fn();
    render(() => (
      <Carousel>
        <CarouselContent>
          <CarouselItem index={0}>一</CarouselItem>
        </CarouselContent>
        <CarouselDots
          data-track="dots"
          style={{ gap: "4px" }}
          onClick={onClick}
        />
      </Carousel>
    ));
    const group = screen.getByRole("group", { name: "Slide navigation" });

    flush();
    expect(group).toHaveAttribute("data-track", "dots");
    expect(group.style.gap).toBe("4px");
    screen.getByRole("button", { name: "Go to slide 1" }).click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("CarouselDots - 当前态与跳转", () => {
  it("初始只有第一个 tab 是选中态", () => {
    setup({ count: 3 });

    flush();

    expect(selected()).toEqual(["true", "false", "false"]);
  });

  it("点击某个 tab 跳转到对应项，并同步 aria-current", () => {
    setup({ count: 3 });

    fireEvent.click(screen.getByRole("button", { name: "Go to slide 3" }));

    flush();

    expect(selected()).toEqual(["false", "false", "true"]);
  });
});

describe("CarouselDots - 本地化覆盖", () => {
  it("aria-label 与 dotLabel 可覆盖默认英文文案", () => {
    render(() => (
      <Carousel>
        <CarouselContent>
          {Array.from({ length: 2 }).map((_, index) => (
            <CarouselItem index={index}>{index}</CarouselItem>
          ))}
        </CarouselContent>
        <CarouselDots
          aria-label="轮播导航"
          dotLabel={(index) => `第 ${index + 1} 张`}
        />
      </Carousel>
    ));

    flush();

    expect(screen.getByRole("group", { name: "轮播导航" })).toBeInTheDocument();
    flush();
    expect(screen.getByRole("button", { name: "第 2 张" })).toBeInTheDocument();
  });
});
