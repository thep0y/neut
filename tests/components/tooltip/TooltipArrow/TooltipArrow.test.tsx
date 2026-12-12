import { fireEvent, render } from "@solidjs/testing-library";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Tooltip } from "~/components/tooltip/Tooltip/Tooltip";
import { TooltipArrow } from "~/components/tooltip/TooltipArrow/TooltipArrow";
import { TooltipContent } from "~/components/tooltip/TooltipContent/TooltipContent";
import {
  TooltipContentContext,
  type TooltipContentContextValue,
} from "~/components/tooltip/TooltipContent/TooltipContent.context";
import { TooltipTrigger } from "~/components/tooltip/TooltipTrigger/TooltipTrigger";
import type { Placement } from "~/lib";
import { flush } from "solid-js";

/**
 * TooltipArrow 是纯装饰（aria-hidden）元素，但它的 data-side / data-align /
 * --arrow-offset 决定箭头贴在 trigger 的哪条边、对齐位置在哪，属于可见行为。
 *
 * 方向与偏移都由 TooltipContent 的 context 提供，因此这里既用真实 Tooltip 走一遍，
 * 也直接构造 context 覆盖"读不到 reference"这类 jsdom 下不好构造的分支。
 */
function renderArrow(
  options: {
    placement?: Placement;
    reference?: Element;
    floating?: HTMLElement;
    class?: any;
  } = {},
) {
  const setArrowElement = vi.fn();
  const value: TooltipContentContextValue = {
    middlewareData: () => ({}),
    reference: () => options.reference,
    floating: () => options.floating,
    placement: () => options.placement ?? "top",
    setArrowElement,
    animationState: () => "open",
  };

  const result = render(() => (
    <TooltipContentContext value={value}>
      <TooltipArrow class={options.class} />
    </TooltipContentContext>
  ));

  return { ...result, setArrowElement };
}

function arrowFrom(container: HTMLElement): HTMLElement {
  return container.querySelector<HTMLElement>('[aria-hidden="true"]')!;
}

function stubWidth(el: HTMLElement, width: number): void {
  el.getBoundingClientRect = () =>
    ({
      top: 100,
      left: 100,
      right: 100 + width,
      bottom: 120,
      width,
      height: 20,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    }) as DOMRect;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TooltipArrow - context 驱动的方向与偏移", () => {
  it("居中摆放时 data-align 回退为 center，读不到 reference 时偏移为 0", () => {
    const { container } = renderArrow({ placement: "left" });
    const arrow = arrowFrom(container);

    flush();

    expect(arrow).toHaveAttribute("data-side", "left");
    flush();
    expect(arrow).toHaveAttribute("data-align", "center");
    flush();
    expect(arrow.style.getPropertyValue("--arrow-offset")).toBe("0px");
  });

  it("对齐方式从 placement 拆出，偏移取 trigger 宽度的一半", () => {
    const reference = document.createElement("div");
    stubWidth(reference, 60);
    const { container } = renderArrow({ placement: "top-start", reference });

    const arrow = arrowFrom(container);
    flush();
    expect(arrow).toHaveAttribute("data-side", "top");
    flush();
    expect(arrow).toHaveAttribute("data-align", "start");
    flush();
    expect(arrow.style.getPropertyValue("--arrow-offset")).toBe("30px");
  });

  it("有 arrow 数据时按 middleware x 计算对齐偏移", () => {
    const reference = document.createElement("div");
    stubWidth(reference, 60);
    const floating = document.createElement("div");
    stubWidth(floating, 200);
    const setArrowElement = vi.fn();
    const value: TooltipContentContextValue = {
      middlewareData: () => ({ arrow: { x: 24, side: "top" } }),
      reference: () => reference,
      floating: () => floating,
      placement: () => "top-start",
      setArrowElement,
      animationState: () => "open",
    };

    const { container } = render(() => (
      <TooltipContentContext value={value}>
        <TooltipArrow />
      </TooltipContentContext>
    ));
    const arrow = arrowFrom(container);
    flush();

    // x=24 是箭头左边缘，类里有 -translate-x-1/2，因此传中心 29
    expect(arrow.style.getPropertyValue("--arrow-offset")).toBe("29px");
  });

  it("align=end 时从 floating 右边缘反推箭头中心", () => {
    const reference = document.createElement("div");
    stubWidth(reference, 60);
    const floating = document.createElement("div");
    stubWidth(floating, 200);
    const value: TooltipContentContextValue = {
      middlewareData: () => ({ arrow: { x: 24, side: "top" } }),
      reference: () => reference,
      floating: () => floating,
      placement: () => "top-end",
      setArrowElement: vi.fn(),
      animationState: () => "open",
    };

    const { container } = render(() => (
      <TooltipContentContext value={value}>
        <TooltipArrow />
      </TooltipContentContext>
    ));
    const arrow = arrowFrom(container);
    flush();

    // floating 宽 200，x=24 是箭头左边缘；end 对齐取右边缘再减半个箭头
    expect(arrow.style.getPropertyValue("--arrow-offset")).toBe("171px");
  });

  it("有 rects 时用 positioner 测量值，不再读 gBCR", () => {
    const reference = document.createElement("div");
    const floating = document.createElement("div");
    const referenceRect = vi.spyOn(reference, "getBoundingClientRect");
    const floatingRect = vi.spyOn(floating, "getBoundingClientRect");
    const value: TooltipContentContextValue = {
      middlewareData: () => ({ arrow: { x: 24, side: "top" } }),
      reference: () => reference,
      floating: () => floating,
      rects: () => ({
        reference: { x: 0, y: 0, width: 60, height: 30 },
        floating: { x: 0, y: 0, width: 200, height: 100 },
      }),
      placement: () => "top-start",
      setArrowElement: vi.fn(),
      animationState: () => "open",
    };

    const { container } = render(() => (
      <TooltipContentContext value={value}>
        <TooltipArrow />
      </TooltipContentContext>
    ));
    const arrow = arrowFrom(container);

    flush();

    expect(arrow.style.getPropertyValue("--arrow-offset")).toBe("29px");
    expect(referenceRect).not.toHaveBeenCalled();
    expect(floatingRect).not.toHaveBeenCalled();
  });

  it("把自己注册给 arrow middleware，并透传 class", () => {
    const { container, setArrowElement } = renderArrow({ class: "my-arrow" });
    const arrow = arrowFrom(container);

    flush();

    expect(setArrowElement.mock.calls[0]?.[0]).toBe(arrow);
    flush();
    expect(arrow.className).toContain("my-arrow");
  });
});

describe("TooltipArrow - 上下文约束", () => {
  it("脱离 <TooltipContent> 渲染时抛中文错误", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() => render(() => <TooltipArrow />)).toThrow(
      "<TooltipArrow> 必须渲染在 <TooltipContent> 内部",
    );

    spy.mockRestore();
  });
});

describe("TooltipArrow - 真实浮层中的装配", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("箭头渲染在 content 内部，方向与含箭头后的 placement 一致", async () => {
    render(() => (
      <Tooltip>
        <TooltipTrigger>悬停我</TooltipTrigger>
        <TooltipContent side="top">
          提示内容
          <TooltipArrow />
        </TooltipContent>
      </Tooltip>
    ));
    stubWidth(document.querySelector("button")!, 60);

    fireEvent.pointerEnter(document.querySelector("button")!);
    await vi.advanceTimersByTimeAsync(700);

    const content = document.querySelector('[role="tooltip"]')!;
    const arrow = content.querySelector<HTMLElement>('[aria-hidden="true"]')!;
    flush();
    expect(content.contains(arrow)).toBe(true);
    flush();
    expect(arrow.style.getPropertyValue("--arrow-offset")).toBe("30px");
    flush();
    expect(arrow).toHaveAttribute("data-side", "top");
  });
});

describe("TooltipArrow - data-slot", () => {
  it("箭头带 data-slot=tooltip-arrow", () => {
    const { container } = renderArrow();

    flush();

    expect(
      container.querySelector('[data-slot="tooltip-arrow"]'),
    ).not.toBeNull();
  });
});
