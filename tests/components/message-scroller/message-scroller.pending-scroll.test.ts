import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPendingScroll } from "~/components/message-scroller/message-scroller.pending-scroll";

function setup() {
  return createPendingScroll({
    getMessageElement: () => undefined,
    scrollToElement: () => false,
    itemCount: () => 0,
    setPendingScroll: vi.fn(),
    markDefaultApplied: vi.fn(),
    capturePrependAnchor: vi.fn(),
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("createPendingScroll", () => {
  it("目标未挂载时排队；重复 schedule 只排一帧；dispose 取消", () => {
    const cancel = vi.spyOn(window, "cancelAnimationFrame");
    const pending = setup();
    expect(pending.scrollToMessage("m1")).toBe(true);

    pending.schedule();
    pending.schedule();
    pending.dispose();

    expect(cancel).toHaveBeenCalledTimes(1);
  });
});
