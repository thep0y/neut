import { createRoot, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import type { CarouselOptions } from "~/components/carousel/Carousel/Carousel.types";
import { useCarousel } from "~/components/carousel/Carousel/useCarousel";

/**
 * `useCarousel` 是 carousel 的唯一状态源：索引算术、可见数派生与 item 注册表。
 * 这里直接驱动它，不经过 DOM（组件层的行为另见 integration 用例）。
 */

function createCarousel(options: CarouselOptions = {}) {
  return createRoot((dispose) => ({ api: useCarousel(options), dispose }));
}

describe("useCarousel - 初始状态", () => {
  it("默认非循环、水平方向、索引 0、无 item", () => {
    const { api } = createCarousel();

    flush();

    expect(api.currentIndex()).toBe(0);
    flush();
    expect(api.itemCount()).toBe(0);
    flush();
    expect(api.itemSize()).toBe(0);
    flush();
    expect(api.viewportSize()).toBe(0);
    flush();
    expect(api.loop()).toBe(false);
    flush();
    expect(api.orientation()).toBe("horizontal");
  });

  it("显式传入 loop 与 vertical 时按其取值", () => {
    const { api } = createCarousel({ loop: true, orientation: "vertical" });

    flush();

    expect(api.loop()).toBe(true);
    flush();
    expect(api.orientation()).toBe("vertical");
  });
});

describe("useCarousel - item 注册计数", () => {
  it("同一 tick 连续注册/注销由函数式 setter 合并", () => {
    const { api } = createCarousel();
    const cleanup1 = api.registerItem();
    api.registerItem();
    const cleanup3 = api.registerItem();
    flush();
    expect(api.itemCount()).toBe(3);

    cleanup1();
    cleanup3();
    flush();
    expect(api.itemCount()).toBe(1);
  });
});

describe("useCarousel - 可见数影响 canScrollNext", () => {
  it("item 尺寸未知（0）时按可见 1 个计算", () => {
    const { api } = createCarousel();
    api.setViewportSize(900);
    api.registerItem();
    flush();
    api.registerItem();
    flush();
    api.registerItem();
    flush();

    // itemSize 仍为 0：3 个 item、可见 1 个 -> 还能往后
    flush();
    expect(api.canScrollNext()).toBe(true);
  });

  it("只把完整显示的 item 计入可见数，并按完整可见数计算边界", () => {
    const { api } = createCarousel();
    api.setItemSize(340);
    api.setViewportSize(1000);
    api.registerItem();
    flush();
    api.registerItem();
    flush();
    api.registerItem();
    flush();

    // 1000 / 340 = 2.94…：只有 2 个完整可见，第 3 个右侧仍有 20px 被裁切。
    flush();
    expect(api.visibleCount()).toBe(2);
    expect(api.canScrollNext()).toBe(true);

    api.scrollNext();

    flush();
    expect(api.currentIndex()).toBe(1);
    expect(api.canScrollNext()).toBe(false);
  });
});

describe("useCarousel - canScrollPrev / canScrollNext", () => {
  it("非循环时首项不能上一张、末项不能下一张", () => {
    const { api } = createCarousel();
    api.registerItem();
    flush();
    api.registerItem();
    flush();
    api.registerItem();
    flush();

    flush();

    expect(api.canScrollPrev()).toBe(false);
    flush();
    expect(api.canScrollNext()).toBe(true);

    api.scrollTo(2);
    flush();
    expect(api.currentIndex()).toBe(2);
    flush();
    expect(api.canScrollPrev()).toBe(true);
    flush();
    expect(api.canScrollNext()).toBe(false);
  });

  it("循环时首项仍可上一张、末项仍可下一张", () => {
    const { api } = createCarousel({ loop: true });
    api.registerItem();
    flush();
    api.registerItem();
    flush();
    api.registerItem();
    flush();

    flush();

    expect(api.canScrollPrev()).toBe(true);
    api.scrollTo(2);
    flush();
    expect(api.canScrollNext()).toBe(true);
  });
});

describe("useCarousel - scrollTo", () => {
  it("非循环时把越界索引夹取到 [0, count - 1]", () => {
    const { api } = createCarousel();
    api.registerItem();
    flush();
    api.registerItem();
    flush();
    api.registerItem();
    flush();

    api.scrollTo(-5);
    flush();
    expect(api.currentIndex()).toBe(0);

    api.scrollTo(99);
    flush();
    expect(api.currentIndex()).toBe(2);

    api.scrollTo(1);
    flush();
    expect(api.currentIndex()).toBe(1);
  });

  it("多张可见时非循环最大索引为 count - visibleCount", () => {
    const { api } = createCarousel();
    api.setItemSize(340);
    api.setViewportSize(1000);
    for (let index = 0; index < 4; index += 1) {
      api.registerItem();
      flush();
    }

    flush();
    expect(api.visibleCount()).toBe(2);
    api.scrollTo(99);
    flush();
    expect(api.currentIndex()).toBe(2);
  });

  it("循环时负数与越界都环绕到另一端", () => {
    const { api } = createCarousel({ loop: true });
    api.registerItem();
    flush();
    api.registerItem();
    flush();
    api.registerItem();
    flush();

    api.scrollTo(3);
    flush();
    expect(api.currentIndex()).toBe(0);

    api.scrollTo(-1);
    flush();
    expect(api.currentIndex()).toBe(2);

    api.scrollTo(4);
    flush();
    expect(api.currentIndex()).toBe(1);
  });

  it("多张可见时循环只在合法起始位置之间环绕", () => {
    const { api } = createCarousel({ loop: true });
    api.setItemSize(340);
    api.setViewportSize(1000);
    for (let index = 0; index < 4; index += 1) {
      api.registerItem();
      flush();
    }

    flush();
    api.scrollTo(3);
    flush();
    expect(api.currentIndex()).toBe(0);
    api.scrollTo(2);
    flush();
    expect(api.currentIndex()).toBe(2);
  });

  it("没有任何 item 时忽略跳转请求", () => {
    const { api } = createCarousel();

    api.scrollTo(2);

    flush();

    expect(api.currentIndex()).toBe(0);
  });
});

describe("useCarousel - 注册", () => {
  it("重复调用注销函数只减一次", () => {
    const { api } = createCarousel();
    const unregister = api.registerItem();
    flush();
    expect(api.itemCount()).toBe(1);

    unregister();
    flush();
    unregister();
    flush();

    expect(api.itemCount()).toBe(0);
  });
});

describe("useCarousel - scrollPrev / scrollNext", () => {
  it("每调用一次只移动一位", () => {
    const { api } = createCarousel();
    api.registerItem();
    flush();
    api.registerItem();
    flush();
    api.registerItem();
    flush();

    api.scrollNext();
    flush();
    expect(api.currentIndex()).toBe(1);

    api.scrollNext();
    flush();
    expect(api.currentIndex()).toBe(2);

    api.scrollPrev();
    flush();
    expect(api.currentIndex()).toBe(1);
  });
});

describe("useCarousel - registerItem", () => {
  it("注册增加 itemCount，注销减少 itemCount", () => {
    const { api } = createCarousel();

    const unregisterA = api.registerItem();
    const unregisterB = api.registerItem();
    flush();
    expect(api.itemCount()).toBe(2);

    unregisterA();
    flush();
    expect(api.itemCount()).toBe(1);

    unregisterB();
    flush();
    expect(api.itemCount()).toBe(0);
  });

  it("item 数量减少后 currentIndex 自动收敛到新的合法起始索引", () => {
    const { api } = createCarousel();
    const cleanups = Array.from({ length: 3 }, () => api.registerItem());
    flush();
    api.scrollTo(2);
    flush();
    expect(api.currentIndex()).toBe(2);

    cleanups[2]!();
    flush();
    expect(api.itemCount()).toBe(2);
    expect(api.currentIndex()).toBe(1);

    cleanups[1]!();
    flush();
    expect(api.currentIndex()).toBe(0);
  });
});
