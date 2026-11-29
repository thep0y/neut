import { renderHook } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { useSlider } from "~/components/slider/Slider/useSlider";
import { flush } from "solid-js";

type Local = Parameters<typeof useSlider>[0]["local"];

/** 只补齐必填项，其余用最常见默认值 */
const DEFAULT_LOCAL = {
  min: 0,
  max: 100,
  step: 1,
  orientation: "horizontal" as const,
  disabled: false,
};

/** 造一份完整的 local（必填项来自 DEFAULT_LOCAL，用例按需覆盖） */
function local(extra: Record<string, unknown> = {}): Local {
  return { ...DEFAULT_LOCAL, ...extra } as unknown as Local;
}

describe("useSlider", () => {
  it("既没有 value 也没有 defaultValue 时，值回退到 [min]", () => {
    const { result } = renderHook(() =>
      useSlider({ local: local({ min: 10 }) }),
    );

    flush();

    expect(result.context.values()).toEqual([10]);
    flush();
    expect(result.context.min()).toBe(10);
  });

  it("单值 defaultValue 初始化内部状态，并暴露步长/上限/方向", () => {
    const { result } = renderHook(() =>
      useSlider({
        local: local({ defaultValue: 30, step: 5, orientation: "vertical" }),
      }),
    );

    flush();

    expect(result.context.values()).toEqual([30]);
    flush();
    expect(result.context.step()).toBe(5);
    flush();
    expect(result.context.max()).toBe(100);
    flush();
    expect(result.context.orientation()).toBe("vertical");
    flush();
    expect(result.context.disabled()).toBe(false);
  });

  it("非受控单值：updateValue 写内部状态，并以数字形式回调", () => {
    const onValueChange = vi.fn();
    const { result } = renderHook(() =>
      useSlider({ local: local({ defaultValue: 30, onValueChange }) }),
    );

    result.context.updateValue(0, 55);

    flush();

    expect(result.context.values()).toEqual([55]);
    flush();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onValueChange).toHaveBeenCalledWith(55, expect.anything());
  });

  it("非受控数组：updateValue 写内部状态，并以数组形式回调", () => {
    const onValueChange = vi.fn();
    const { result } = renderHook(() =>
      useSlider({
        local: local({ defaultValue: [10, 20], onValueChange }),
      }),
    );

    result.context.updateValue(1, 35);

    flush();

    expect(result.context.values()).toEqual([10, 35]);
    flush();
    expect(onValueChange).toHaveBeenCalledWith([10, 35], expect.anything());
  });

  it("受控模式下 updateValue 只回调，不改内部状态", () => {
    const onValueChange = vi.fn();
    const { result } = renderHook(() =>
      useSlider({ local: local({ value: 20, onValueChange }) }),
    );

    result.context.updateValue(0, 50);

    flush();

    expect(result.context.values()).toEqual([20]);
    flush();
    expect(onValueChange).toHaveBeenCalledWith(50, expect.anything());
  });

  it("受控数组模式下 updateValue 只回调，不改内部状态", () => {
    const onValueChange = vi.fn();
    const { result } = renderHook(() =>
      useSlider({
        local: local({ value: [10, 80], onValueChange }),
      }),
    );

    result.context.updateValue(0, 40);

    flush();

    expect(result.context.values()).toEqual([10, 80]);
    flush();
    expect(onValueChange).toHaveBeenCalledWith([40, 80], expect.anything());
  });

  it("没有 onValueChange 时更新值不报错", () => {
    const { result } = renderHook(() =>
      useSlider({ local: local({ defaultValue: 0 }) }),
    );

    result.context.updateValue(0, 60);

    flush();

    expect(result.context.values()).toEqual([60]);
  });

  it("snapValue 把原始值吸附到 step 并夹取到 [min, max]", () => {
    const { result } = renderHook(() =>
      useSlider({ local: local({ step: 10 }) }),
    );

    result.context.updateValue(0, 23);
    flush();
    expect(result.context.values()).toEqual([20]);

    result.context.updateValue(0, 999);
    flush();
    expect(result.context.values()).toEqual([100]);

    result.context.updateValue(0, -999);
    flush();
    expect(result.context.values()).toEqual([0]);
  });

  it("step 带小数时按 step 的小数位数取整，避免浮点尾巴", () => {
    const { result } = renderHook(() =>
      useSlider({ local: local({ step: 0.05 }) }),
    );

    result.context.updateValue(0, 0.333);

    flush();

    expect(result.context.values()).toEqual([0.35]);
  });

  it("多 thumb：后面的 thumb 不允许越过前一个（夹到前值 + 一步）", () => {
    const onValueChange = vi.fn();
    const { result } = renderHook(() =>
      useSlider({
        local: local({ defaultValue: [20, 60], onValueChange }),
      }),
    );

    result.context.updateValue(1, 10);

    flush();

    expect(result.context.values()).toEqual([20, 21]);
    flush();
    expect(onValueChange).toHaveBeenCalledWith([20, 21], expect.anything());
  });

  it("多 thumb：前面的 thumb 不允许越过后一个（夹到后值 - 一步）", () => {
    const { result } = renderHook(() =>
      useSlider({ local: local({ defaultValue: [20, 60] }) }),
    );

    result.context.updateValue(0, 90);

    flush();

    expect(result.context.values()).toEqual([59, 60]);
  });

  it("多 thumb：不与相邻 thumb 冲突时按原始值落位", () => {
    const { result } = renderHook(() =>
      useSlider({ local: local({ defaultValue: [20, 60] }) }),
    );

    result.context.updateValue(1, 90);

    flush();

    expect(result.context.values()).toEqual([20, 90]);
  });

  it("trackRef 默认 undefined，setTrackRef 后能读回元素", () => {
    const { result } = renderHook(() =>
      useSlider({ local: local({ defaultValue: 0 }) }),
    );
    flush();
    expect(result.context.trackRef()).toBeUndefined();

    const track = document.createElement("div");
    result.context.setTrackRef(track);

    flush();

    expect(result.context.trackRef()).toBe(track);
  });

  it("activeThumbIndex 默认 0，可被显式改写", () => {
    const { result } = renderHook(() =>
      useSlider({ local: local({ defaultValue: [10, 20] }) }),
    );
    flush();
    expect(result.context.activeThumbIndex()).toBe(0);

    result.context.setActiveThumbIndex(1);

    flush();

    expect(result.context.activeThumbIndex()).toBe(1);
  });
});
