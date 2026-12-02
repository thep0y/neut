import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { scrollableData } from "~/components/message-scroller/message-scroller.utils";
import { useMessageScroller } from "~/components/message-scroller/useMessageScroller";
import { useMessageScrollerScrollable } from "~/components/message-scroller/useMessageScrollerScrollable";
import { useMessageScrollerVisibility } from "~/components/message-scroller/useMessageScrollerVisibility";
import {
  fakeContext,
  renderInContext,
} from "~tests/components/message-scroller/test-utils";

describe("scrollableData", () => {
  it("都不可滚时返回 undefined（属性从 DOM 上消失）", () => {
    flush();
    expect(
      scrollableData(
        () => false,
        () => false,
      ),
    ).toBeUndefined();
  });

  it("只能向 start 滚时返回 start", () => {
    flush();
    expect(
      scrollableData(
        () => true,
        () => false,
      ),
    ).toBe("start");
  });

  it("只能向 end 滚时返回 end", () => {
    flush();
    expect(
      scrollableData(
        () => false,
        () => true,
      ),
    ).toBe("end");
  });

  it("两端都可滚时返回空格分隔的 start end", () => {
    flush();
    expect(
      scrollableData(
        () => true,
        () => true,
      ),
    ).toBe("start end");
  });

  it("是响应式的：信号变化后重新求值", () => {
    const [start, setStart] = createSignal(false);
    const [end, setEnd] = createSignal(false);
    const data = () => scrollableData(start, end);

    flush();

    expect(data()).toBeUndefined();

    setStart(true);
    flush();
    expect(data()).toBe("start");

    setEnd(true);
    flush();
    expect(data()).toBe("start end");

    setStart(false);
    setEnd(false);
    flush();
    expect(data()).toBeUndefined();
  });
});

describe("useMessageScroller", () => {
  it("转发三个滚动命令", () => {
    const scrollToStart = vi.fn(() => true);
    const scrollToEnd = vi.fn(() => true);
    const scrollToMessage = vi.fn(() => true);
    const { result } = renderInContext(
      useMessageScroller,
      fakeContext({ scrollToStart, scrollToEnd, scrollToMessage }),
    );

    flush();

    expect(result.scrollToStart()).toBe(true);
    flush();
    expect(result.scrollToEnd()).toBe(true);
    flush();
    expect(result.scrollToMessage("m1")).toBe(true);
    flush();
    expect(scrollToMessage).toHaveBeenCalledWith("m1");
  });

  it("脱离 Provider 使用时抛中文错误", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() => renderHook(useMessageScroller)).toThrow(
      "<useMessageScroller> 必须渲染在 <MessageScrollerProvider> 内部",
    );

    spy.mockRestore();
  });
});

describe("useMessageScrollerScrollable", () => {
  it("透传 start / end 信号", () => {
    const { result } = renderInContext(
      useMessageScrollerScrollable,
      fakeContext({ scrollableStart: () => true, scrollableEnd: () => false }),
    );

    flush();

    expect(result.start()).toBe(true);
    flush();
    expect(result.end()).toBe(false);
  });

  it("脱离 Provider 使用时抛中文错误", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() => renderHook(useMessageScrollerScrollable)).toThrow(
      "<useMessageScrollerScrollable> 必须渲染在 <MessageScrollerProvider> 内部",
    );

    spy.mockRestore();
  });
});

describe("useMessageScrollerVisibility", () => {
  it("挂载时订阅、卸载时退订", () => {
    const unsubscribe = vi.fn();
    const subscribeVisibility = vi.fn(() => unsubscribe);

    const view = renderInContext(
      useMessageScrollerVisibility,
      fakeContext({ subscribeVisibility }),
    );

    flush();

    expect(subscribeVisibility).toHaveBeenCalledTimes(1);
    flush();
    expect(unsubscribe).not.toHaveBeenCalled();

    view.cleanup();

    flush();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it("透传 currentAnchorId 与 visibleMessageIds", () => {
    const { result } = renderInContext(
      useMessageScrollerVisibility,
      fakeContext({
        currentAnchorId: () => "turn-2",
        visibleMessageIds: () => ["m1", "m2"],
      }),
    );

    flush();

    expect(result.currentAnchorId()).toBe("turn-2");
    flush();
    expect(result.visibleMessageIds()).toEqual(["m1", "m2"]);
  });

  it("脱离 Provider 使用时抛中文错误", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() => renderHook(useMessageScrollerVisibility)).toThrow(
      "<useMessageScrollerVisibility> 必须渲染在 <MessageScrollerProvider> 内部",
    );

    spy.mockRestore();
  });
});
