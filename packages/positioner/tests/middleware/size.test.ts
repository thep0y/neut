import { describe, expect, it, vi } from "vitest";
import { asDOMRect, VIEWPORT, middlewareState, rect } from "~tests/test-utils";
import { size } from "@neut/positioner/middleware/size";

describe("size", () => {
  it("middleware 名为 size", () => {
    expect(size().name).toBe("size");
  });

  it("从浮层左上角算到边界右下角的可用空间", () => {
    const result = size({ boundary: VIEWPORT }).fn(
      middlewareState({
        x: 300,
        y: 200,
        placement: "bottom",
        floating: rect(0, 0, 200, 100),
      }),
    );

    expect(result.data).toEqual({
      availableWidth: 700, // 1000 - 300
      availableHeight: 600, // 800 - 200
    });
  });

  it("坐标在边界外时可用空间为负（交给调用方决定是否钳制）", () => {
    const result = size({ boundary: VIEWPORT }).fn(
      middlewareState({
        x: 1200,
        y: 900,
        placement: "bottom",
        floating: rect(0, 0, 200, 100),
      }),
    );

    expect(result.data).toEqual({
      availableWidth: -200,
      availableHeight: -100,
    });
  });

  it("apply 回调收到可用空间与完整 state", () => {
    const apply = vi.fn();
    const state = middlewareState({
      x: 100,
      y: 100,
      placement: "bottom",
      floating: rect(0, 0, 200, 100),
    });

    size({ boundary: VIEWPORT, apply }).fn(state);

    expect(apply).toHaveBeenCalledTimes(1);
    expect(apply).toHaveBeenCalledWith(
      { availableWidth: 900, availableHeight: 700 },
      state,
    );
  });

  it("apply 改变浮层尺寸时 reset 让后续 middleware 用新 rect", () => {
    const floatingEl = document.createElement("div");
    vi.spyOn(floatingEl, "getBoundingClientRect").mockReturnValue(
      asDOMRect(rect(0, 0, 200, 50)),
    );
    const state = middlewareState({
      x: 100,
      y: 100,
      placement: "bottom",
      floating: rect(0, 0, 200, 100),
    });
    state.elements = { ...state.elements, floating: floatingEl };

    const result = size({ boundary: VIEWPORT, apply: () => {} }).fn(state);

    expect(result.reset).toBe(true);
  });

  it("已经 apply 过时不再重复调用，也不再 reset", () => {
    const apply = vi.fn();
    const state = middlewareState({
      x: 100,
      y: 100,
      placement: "bottom",
      floating: rect(0, 0, 200, 100),
    });
    state.middlewareData = {
      size: { availableWidth: 900, availableHeight: 700 },
    };

    const result = size({ boundary: VIEWPORT, apply }).fn(state);

    expect(apply).not.toHaveBeenCalled();
    expect(result.reset).toBeUndefined();
  });

  it("未传 apply 时不报错", () => {
    expect(() =>
      size({ boundary: VIEWPORT }).fn(
        middlewareState({ x: 0, y: 0, placement: "bottom" }),
      ),
    ).not.toThrow();
  });

  it("不改变坐标", () => {
    const result = size({ boundary: VIEWPORT }).fn(
      middlewareState({ x: 100, y: 100, placement: "bottom" }),
    );

    expect(result.x).toBeUndefined();
    expect(result.y).toBeUndefined();
  });

  it("自定义边界生效", () => {
    const result = size({ boundary: rect(50, 60, 200, 300) }).fn(
      middlewareState({
        x: 100,
        y: 100,
        placement: "bottom",
        floating: rect(0, 0, 50, 20),
      }),
    );

    expect(result.data).toEqual({
      availableWidth: 150, // 50+200-100
      availableHeight: 260, // 60+300-100
    });
  });

  it("缺省边界时用视口尺寸并受 padding 收缩", () => {
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value: 1000,
    });
    Object.defineProperty(document.documentElement, "clientHeight", {
      configurable: true,
      value: 800,
    });

    try {
      const result = size({ padding: 20 }).fn(
        middlewareState({
          x: 100,
          y: 100,
          placement: "bottom",
          floating: rect(0, 0, 50, 20),
        }),
      );

      // 边界 20..980 / 20..780 => 可用宽 880、可用高 680
      expect(result.data).toEqual({
        availableWidth: 880,
        availableHeight: 680,
      });
    } finally {
      Reflect.deleteProperty(document.documentElement, "clientWidth");
      Reflect.deleteProperty(document.documentElement, "clientHeight");
    }
  });
});

describe("size - 按摆放侧计算可用空间", () => {
  it("placement=top 时可用高度从边界上沿算到浮层底边", () => {
    const result = size({ boundary: VIEWPORT }).fn(
      middlewareState({
        x: 300,
        y: 200,
        placement: "top",
        floating: rect(0, 0, 200, 100),
      }),
    );

    // 浮层 y=200..300，上方可用 = 300 - 0
    expect(result.data).toEqual({
      availableWidth: 700,
      availableHeight: 300,
    });
  });

  it("placement=left 时可用宽度从边界左沿算到浮层右边", () => {
    const result = size({ boundary: VIEWPORT }).fn(
      middlewareState({
        x: 300,
        y: 200,
        placement: "left",
        floating: rect(0, 0, 200, 100),
      }),
    );

    // 浮层 x=300..500，左侧可用 = 500 - 0
    expect(result.data).toEqual({
      availableWidth: 500,
      availableHeight: 600,
    });
  });

  it("placement=right / bottom 仍按到边界右下沿计算", () => {
    const right = size({ boundary: VIEWPORT }).fn(
      middlewareState({
        x: 300,
        y: 200,
        placement: "right",
        floating: rect(0, 0, 200, 100),
      }),
    );

    expect(right.data).toEqual({
      availableWidth: 700, // 1000 - 300
      availableHeight: 600, // 800 - 200
    });
  });

  it("top/left 且浮层已越出边界时可用空间为负", () => {
    const top = size({ boundary: VIEWPORT }).fn(
      middlewareState({
        x: 100,
        y: -150,
        placement: "top",
        floating: rect(0, 0, 200, 100),
      }),
    );

    // y=-150..-50 完全在边界上方 → -50 - 0 = -50
    expect(top.data).toEqual({
      availableWidth: 900,
      availableHeight: -50,
    });
  });
});
