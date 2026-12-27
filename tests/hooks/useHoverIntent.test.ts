import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useHoverIntent } from "~/hooks/useHoverIntent";

describe("useHoverIntent - 延迟期间的状态竞争", () => {
  afterEach(() => vi.useRealTimers());

  it("disabled 变真时取消待执行的打开定时器", () => {
    vi.useFakeTimers();
    const [open, setOpen] = createSignal(false);
    const [disabled, setDisabled] = createSignal(false);
    const commit = vi.fn();
    let api!: ReturnType<typeof useHoverIntent<"hover">>;
    renderHook(() => {
      api = useHoverIntent({
        open,
        disabled,
        commit,
        openDelay: () => 100,
        closeDelay: () => 50,
      });
      return api;
    });

    api.requestOpen("hover");
    setDisabled(true);
    flush();
    vi.advanceTimersByTime(200);
    expect(commit).not.toHaveBeenCalled();
    setOpen(false);
  });

  it("延迟期间已被外部打开时不再重复提交 opened", () => {
    vi.useFakeTimers();
    const [open, setOpen] = createSignal(false);
    const commit = vi.fn();
    let api!: ReturnType<typeof useHoverIntent<"hover">>;
    renderHook(() => {
      api = useHoverIntent({
        open,
        disabled: () => false,
        commit,
        openDelay: () => 100,
        closeDelay: () => 50,
      });
      return api;
    });

    api.requestOpen("hover");
    setOpen(true);
    flush();
    vi.advanceTimersByTime(200);
    expect(commit).not.toHaveBeenCalled();
  });
});
