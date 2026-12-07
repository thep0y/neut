import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { createRefEffect } from "~/utils/ref";

describe("createRefEffect", () => {
  it("服务端没有 window 时 ref 是 no-op，不注册监听", () => {
    vi.stubGlobal("window", undefined);
    try {
      const setup = vi.fn(() => vi.fn());
      const ref = createRefEffect<HTMLDivElement>(setup);
      ref(document.createElement("div"));
      expect(setup).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("元素卸载时执行 setup 返回的 cleanup", () => {
    const setup = vi.fn(() => vi.fn());
    function Comp() {
      const ref = createRefEffect<HTMLDivElement>(setup);
      return <div ref={ref} />;
    }

    const { unmount } = render(() => <Comp />);
    flush();
    expect(setup).toHaveBeenCalledTimes(1);

    unmount();
    flush();

    expect(setup.mock.results[0]?.value).toHaveBeenCalledTimes(1);
  });
});
