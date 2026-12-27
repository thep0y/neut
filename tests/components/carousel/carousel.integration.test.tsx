import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import { normalizeTransform } from "~tests/utils/css-style";
import { describe, expect, it, vi } from "vitest";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "~/components/carousel";
import {
  stubOffsetBox,
  stubResizeObserver,
  type ResizeObserverStub,
} from "~tests/components/carousel/test-utils";

/**
 * carousel 整机行为：真实组装 Carousel + Content + Item + Dots + Next/Previous，
 * 用可手动触发的 ResizeObserver 提供尺寸（jsdom 无布局），断言导航、边界、
 * 位移与自动播放这些用户可见的结果。
 */

const selected = () =>
  screen
    .getAllByRole("button", { name: /^Go to slide/ })
    .map((tab) =>
      tab.getAttribute("aria-current") === "true" ? "true" : "false",
    );

/**
 * slide 用 aria-hidden 表达非当前项，被 aria-hidden 的元素不在无障碍树里，
 * 角色查询拿不到，只能按 data-slot 取（TESTING.md §5.1 的第 3 优先级）。
 */
const slideHidden = (container: HTMLElement, index: number) => {
  const slides = container.querySelectorAll('[data-slot="carousel-item"]');
  return slides[index].getAttribute("aria-hidden");
};

function queryTrack(container: HTMLElement) {
  const viewport = container.querySelector<HTMLElement>(
    '[data-slot="carousel-content"]',
  ) as HTMLElement;
  return viewport.firstElementChild as HTMLElement;
}

/** jsdom 恒为 0：显式给 item / viewport 造尺寸并触发一次重新测量 */
function applyLayout(
  resizeObserver: ResizeObserverStub,
  container: HTMLElement,
  layout: {
    itemWidth?: number;
    itemHeight?: number;
    viewportWidth?: number;
    viewportHeight?: number;
  },
) {
  const viewport = container.querySelector<HTMLElement>(
    '[data-slot="carousel-content"]',
  ) as HTMLElement;
  const item = viewport.firstElementChild?.firstElementChild as HTMLElement;
  stubOffsetBox(item, { width: layout.itemWidth, height: layout.itemHeight });
  stubOffsetBox(viewport, {
    width: layout.viewportWidth,
    height: layout.viewportHeight,
  });
  resizeObserver.triggerAll();
}

function CarouselFixture(props: {
  orientation?: "horizontal" | "vertical";
  loop?: boolean;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  count?: number;
}) {
  const count = props.count ?? 3;
  return (
    <Carousel
      orientation={props.orientation}
      loop={props.loop}
      autoPlay={props.autoPlay}
      autoPlayInterval={props.autoPlayInterval}
    >
      <CarouselContent>
        <For each={Array.from({ length: count })}>
          {(_, index) => (
            <CarouselItem
              index={index()}
            >{`第 ${index() + 1} 张`}</CarouselItem>
          )}
        </For>
      </CarouselContent>
      <CarouselDots />
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  );
}

describe("carousel 整机 - 水平导航", () => {
  it("点击下一张/上一张同步索引、dots、slide aria-hidden 与 track 位移", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={3} />);
    applyLayout(resizeObserver, container, {
      itemWidth: 200,
      viewportWidth: 200,
    });

    flush();

    expect(slideHidden(container, 0)).toBe("false");
    flush();
    expect(slideHidden(container, 1)).toBe("true");
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-0px, 0, 0);"),
    );

    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));

    flush();

    expect(selected()).toEqual(["false", "true", "false"]);
    flush();
    expect(slideHidden(container, 0)).toBe("true");
    flush();
    expect(slideHidden(container, 1)).toBe("false");
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-200px, 0, 0);"),
    );

    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));

    flush();

    expect(selected()).toEqual(["true", "false", "false"]);
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-0px, 0, 0);"),
    );
  });

  it("一屏可见多个时，只有走到最后一个可见组合才禁用下一张", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={5} />);
    // item 200 / viewport 600 -> 一屏 3 个
    applyLayout(resizeObserver, container, {
      itemWidth: 200,
      viewportWidth: 600,
    });

    const next = screen.getByRole("button", { name: "Next slide" });
    flush();
    expect(next).toBeEnabled();
    // 一屏 3 个：当前索引 0 时 0/1/2 都可见，不能被 aria-hidden 摘掉
    flush();
    expect([0, 1, 2, 3, 4].map((i) => slideHidden(container, i))).toEqual([
      "false",
      "false",
      "false",
      "true",
      "true",
    ]);

    fireEvent.click(next);
    flush();
    expect(next).toBeEnabled();

    fireEvent.click(next);
    flush();
    expect(selected()).toEqual(["false", "false", "true"]);
    flush();
    expect([0, 1, 2, 3, 4].map((i) => slideHidden(container, i))).toEqual([
      "true",
      "true",
      "false",
      "false",
      "false",
    ]);
    flush();
    expect(next).toBeDisabled();
  });

  it("多张可见时 dots 只到最后一个合法起始页，End 不会滚出轨道空白", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={5} />);
    applyLayout(resizeObserver, container, {
      itemWidth: 200,
      viewportWidth: 600,
    });

    flush();
    const dots = screen.getAllByRole("button", { name: /^Go to slide/ });
    expect(dots).toHaveLength(3);

    fireEvent.click(dots[2]!);
    flush();
    expect(selected()).toEqual(["false", "false", "true"]);
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-400px, 0, 0);"),
    );

    const root = container.querySelector("[data-slot=carousel]") as HTMLElement;
    fireEvent.keyDown(root, { key: "Home" });
    fireEvent.keyDown(root, { key: "End" });
    flush();
    expect(selected()).toEqual(["false", "false", "true"]);
  });

  it("非整除列宽时轨道位移受最大可滚动距离约束，不露出尾部空白", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={3} />);
    applyLayout(resizeObserver, container, {
      itemWidth: 340,
      viewportWidth: 1000,
    });

    flush();
    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-20px, 0, 0);"),
    );
    expect(screen.getByRole("button", { name: "Next slide" })).toBeDisabled();
  });
});

/** 派发一次 pointer 手势；默认按下→移动→抬起 */
function swipe(
  viewport: HTMLElement,
  options: {
    from: number;
    to: number;
    axis?: "x" | "y";
    pointerType?: string;
    pointerId?: number;
    up?: boolean;
  },
) {
  const {
    from,
    to,
    axis = "x",
    pointerType = "touch",
    pointerId = 1,
    up = true,
  } = options;
  const point = (value: number) =>
    axis === "x"
      ? { clientX: value, clientY: 10 }
      : { clientX: 10, clientY: value };

  fireEvent.pointerDown(viewport, {
    pointerId,
    pointerType,
    ...point(from),
  });
  fireEvent.pointerMove(viewport, {
    pointerId,
    pointerType,
    ...point(to),
  });
  if (up) {
    fireEvent.pointerUp(viewport, {
      pointerId,
      pointerType,
      ...point(to),
    });
  }
}

describe("carousel 整机 - 触摸拖拽", () => {
  it("左滑超过阈值进入下一张", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={3} />);
    applyLayout(resizeObserver, container, {
      itemWidth: 200,
      viewportWidth: 200,
    });
    const viewport = container.querySelector<HTMLElement>(
      '[data-slot="carousel-content"]',
    )!;

    swipe(viewport, { from: 300, to: 100 });

    flush();

    expect(selected()).toEqual(["false", "true", "false"]);
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-200px, 0, 0);"),
    );
  });

  it("位移不足阈值时回弹，不切换索引", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={3} />);
    applyLayout(resizeObserver, container, {
      itemWidth: 200,
      viewportWidth: 200,
    });
    const viewport = container.querySelector<HTMLElement>(
      '[data-slot="carousel-content"]',
    )!;

    swipe(viewport, { from: 300, to: 290, up: false });

    flush();

    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-10px, 0, 0);"),
    );

    fireEvent.pointerUp(viewport, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 290,
      clientY: 10,
    });

    flush();

    expect(selected()).toEqual(["true", "false", "false"]);
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-0px, 0, 0);"),
    );
  });

  it("右滑超过阈值返回上一张", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={3} />);
    applyLayout(resizeObserver, container, {
      itemWidth: 200,
      viewportWidth: 200,
    });
    const viewport = container.querySelector<HTMLElement>(
      '[data-slot="carousel-content"]',
    )!;

    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    flush();
    expect(selected()).toEqual(["false", "true", "false"]);

    swipe(viewport, { from: 100, to: 300 });

    flush();

    expect(selected()).toEqual(["true", "false", "false"]);
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-0px, 0, 0);"),
    );
  });

  it("垂直方向用 clientY 计算位移", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => (
      <CarouselFixture orientation="vertical" count={3} />
    ));
    applyLayout(resizeObserver, container, {
      itemHeight: 150,
      viewportHeight: 150,
    });
    const viewport = container.querySelector<HTMLElement>(
      '[data-slot="carousel-content"]',
    )!;

    swipe(viewport, { from: 300, to: 100, axis: "y" });

    flush();

    expect(selected()).toEqual(["false", "true", "false"]);
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(0, -150px, 0);"),
    );
  });

  it("鼠标拖动不接管（桌面端保留文本选择与点击）", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={3} />);
    applyLayout(resizeObserver, container, {
      itemWidth: 200,
      viewportWidth: 200,
    });
    const viewport = container.querySelector<HTMLElement>(
      '[data-slot="carousel-content"]',
    )!;

    swipe(viewport, { from: 300, to: 100, pointerType: "mouse" });

    flush();

    expect(selected()).toEqual(["true", "false", "false"]);
    flush();
    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-0px, 0, 0);"),
    );
  });

  it("忽略非当前 pointerId 的 move", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => <CarouselFixture count={3} />);
    applyLayout(resizeObserver, container, {
      itemWidth: 200,
      viewportWidth: 200,
    });
    const viewport = container.querySelector<HTMLElement>(
      '[data-slot="carousel-content"]',
    )!;

    fireEvent.pointerDown(viewport, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 300,
      clientY: 10,
    });
    fireEvent.pointerMove(viewport, {
      pointerId: 2,
      pointerType: "touch",
      clientX: 100,
      clientY: 10,
    });

    flush();

    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(-0px, 0, 0);"),
    );

    // 非当前 pointerId 的 pointerup 也不能结束手势
    fireEvent.pointerUp(viewport, {
      pointerId: 2,
      pointerType: "touch",
      clientX: 100,
      clientY: 10,
    });
    flush();
    expect(selected()).toEqual(["true", "false", "false"]);

    fireEvent.pointerUp(viewport, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 300,
      clientY: 10,
    });
  });
});

describe("carousel 整机 - 垂直导航", () => {
  it("垂直方向位移走 Y 轴", () => {
    const resizeObserver = stubResizeObserver();
    const { container } = render(() => (
      <CarouselFixture orientation="vertical" count={3} />
    ));
    applyLayout(resizeObserver, container, {
      itemHeight: 150,
      viewportHeight: 150,
    });

    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));

    flush();

    expect(normalizeTransform(queryTrack(container).style.transform)).toBe(
      normalizeTransform("transform: translate3d(0, -150px, 0);"),
    );
    flush();
    expect(selected()).toEqual(["false", "true", "false"]);
  });
});

describe("carousel 整机 - 循环", () => {
  it("loop=true 时连续下一张会从末项回到首项", () => {
    render(() => <CarouselFixture count={3} loop />);
    const next = screen.getByRole("button", { name: "Next slide" });

    fireEvent.click(next);
    flush();
    fireEvent.click(next);
    flush();
    expect(selected()).toEqual(["false", "false", "true"]);

    fireEvent.click(next);
    flush();
    expect(selected()).toEqual(["true", "false", "false"]);
  });
});

describe("carousel 整机 - 自动播放", () => {
  it("autoPlay 未显式指定间隔时按 3000ms 推进，卸载后停止", () => {
    vi.useFakeTimers();
    const { unmount } = render(() => <CarouselFixture autoPlay count={3} />);

    vi.advanceTimersByTime(2999);
    flush();
    expect(selected()).toEqual(["true", "false", "false"]);

    vi.advanceTimersByTime(1);
    flush();
    expect(selected()).toEqual(["false", "true", "false"]);

    unmount();
    vi.advanceTimersByTime(10_000);
    // 卸载后不再有 DOM 可断言；用 mock 的定时器剩余数量间接确认已清理
    flush();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("autoPlayInterval 生效", () => {
    vi.useFakeTimers();
    render(() => <CarouselFixture autoPlay autoPlayInterval={500} count={3} />);

    vi.advanceTimersByTime(500);
    flush();
    expect(selected()).toEqual(["false", "true", "false"]);
  });
});

describe("carousel 整机 - 动态 item", () => {
  it("增删 item 时 dots 数量与边界随之变化", () => {
    const [count, setCount] = createSignal(2);
    const { unmount } = render(() => (
      <Carousel loop={false}>
        <CarouselContent>
          <For each={Array.from({ length: count() })}>
            {(_, index) => (
              <CarouselItem
                index={index()}
              >{`第 ${index() + 1} 张`}</CarouselItem>
            )}
          </For>
        </CarouselContent>
        <CarouselDots />
        <CarouselNext />
      </Carousel>
    ));

    flush();

    expect(
      screen.getAllByRole("button", { name: /^Go to slide/ }),
    ).toHaveLength(2);

    setCount(3);
    flush();
    expect(
      screen.getAllByRole("button", { name: /^Go to slide/ }),
    ).toHaveLength(3);

    setCount(1);
    flush();
    expect(
      screen.getAllByRole("button", { name: /^Go to slide/ }),
    ).toHaveLength(1);
    flush();
    expect(screen.getByRole("button", { name: "Next slide" })).toBeDisabled();

    unmount();
  });
});

/**
 * 键盘导航（回归）。
 *
 * 此前 `Carousel` 把调用时仍为 `undefined` 的 `rootRef` **按值**传给
 * `useKeyboardNavigation`，之后 ref 被赋值也不会回填，`createEffect` 又不依赖
 * 任何 signal，于是根元素上根本没有 keydown 监听——键盘导航完全失效。
 * 现在 ref 是 signal（Accessor），监听器在挂载后补挂上。
 */
describe("carousel 整机 - 键盘导航", () => {
  it("方向键翻页：ArrowRight 到第二张、ArrowLeft 回到第一张", () => {
    const { container } = render(() => <CarouselFixture count={3} />);
    const root = container.querySelector<HTMLElement>(
      '[data-slot="carousel"]',
    ) as HTMLElement;

    flush();

    expect(fireEvent.keyDown(root, { key: "ArrowRight" })).toBe(false);
    flush();
    expect(selected()).toEqual(["false", "true", "false"]);

    flush();

    expect(fireEvent.keyDown(root, { key: "ArrowLeft" })).toBe(false);
    flush();
    expect(selected()).toEqual(["true", "false", "false"]);
  });

  it("Home / End 跳到首尾", () => {
    const { container } = render(() => <CarouselFixture count={3} />);
    const root = container.querySelector<HTMLElement>(
      '[data-slot="carousel"]',
    ) as HTMLElement;

    fireEvent.keyDown(root, { key: "End" });
    flush();
    expect(selected()).toEqual(["false", "false", "true"]);

    fireEvent.keyDown(root, { key: "Home" });
    flush();
    expect(selected()).toEqual(["true", "false", "false"]);
  });

  it("无关按键不翻页、也不阻止默认行为", () => {
    const { container } = render(() => <CarouselFixture count={3} />);
    const root = container.querySelector<HTMLElement>(
      '[data-slot="carousel"]',
    ) as HTMLElement;

    flush();

    expect(fireEvent.keyDown(root, { key: "a" })).toBe(true);
    flush();
    expect(selected()).toEqual(["true", "false", "false"]);
  });

  it("横向 RTL 下左右键方向反转", () => {
    const { container } = render(() => (
      <Carousel dir="rtl">
        <CarouselContent>
          <CarouselItem index={0}>一</CarouselItem>
          <CarouselItem index={1}>二</CarouselItem>
        </CarouselContent>
        <CarouselDots />
      </Carousel>
    ));
    const root = container.querySelector("[data-slot=carousel]") as HTMLElement;
    root.style.direction = "rtl";

    flush();
    fireEvent.keyDown(root, { key: "ArrowLeft" });
    flush();
    expect(selected()).toEqual(["false", "true"]);

    fireEvent.keyDown(root, { key: "ArrowRight" });
    flush();
    expect(selected()).toEqual(["true", "false"]);
  });
});
