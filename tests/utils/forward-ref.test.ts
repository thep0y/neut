import { describe, expect, it, vi } from "vitest";
import { forwardRef } from "~/utils/forward-ref";

/**
 * `forwardRef` 负责把调用方的 ref prop 安全地转发给元素。
 *
 * 它存在的理由：ref 回调运行在未跟踪作用域，若直接在其中读 merge/props 视图，
 * Solid 2 会报 STRICT_READ_UNTRACKED；因此读取放在 `untrack` 里。这里验证
 * 它按 Solid 的 Ref 约定调用回调、展开嵌套数组、并对 undefined 保持无操作。
 */
describe("forwardRef", () => {
  it("把元素传给回调 ref", () => {
    const el = document.createElement("div");
    const ref = vi.fn();

    forwardRef(() => ref)(el);

    expect(ref).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledWith(el);
  });

  it("递归展开嵌套数组 ref", () => {
    const el = document.createElement("div");
    const first = vi.fn();
    const second = vi.fn();

    forwardRef(() => [first, [second, undefined]])(el);

    expect(first).toHaveBeenCalledWith(el);
    expect(second).toHaveBeenCalledWith(el);
  });

  it("ref 为 undefined 时不做任何事", () => {
    const el = document.createElement("div");

    expect(() => forwardRef(() => undefined)(el)).not.toThrow();
  });
});
