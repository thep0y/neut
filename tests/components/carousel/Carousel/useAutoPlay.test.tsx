import { render, renderHook } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { useAutoPlay } from "~/components/carousel/Carousel/useAutoPlay";
import { createSignal, flush } from "solid-js";

/**
 * `useAutoPlay` 的定时器编排。假定时器用于让 interval 确定性触发
 * （TESTING.md §5.6 / §4.5：时间属于系统边界）。
 */

function Host(props: {
  enabled: boolean;
  interval?: number;
  onNext: () => void;
}) {
  const [root, setRoot] = createSignal<HTMLElement>();
  useAutoPlay({
    enabled: () => props.enabled,
    interval: () => props.interval ?? 1000,
    scrollNext: props.onNext,
    root,
  });
  return <div data-testid="autoplay-host" ref={setRoot} />;
}

describe("useAutoPlay - 暂停条件", () => {
  it("hover 暂停，离开后恢复", () => {
    vi.useFakeTimers();
    const root = document.createElement("div");
    document.body.appendChild(root);
    const onNext = vi.fn();
    renderHook(() =>
      useAutoPlay({
        enabled: () => true,
        interval: () => 1000,
        scrollNext: onNext,
        root: () => root,
      }),
    );
    flush();

    root.dispatchEvent(new Event("pointerenter"));
    flush();
    vi.advanceTimersByTime(5000);
    flush();
    expect(onNext).not.toHaveBeenCalled();

    root.dispatchEvent(new Event("pointerleave"));
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(onNext).toHaveBeenCalledTimes(1);
    root.remove();
  });

  it("focus 暂停，失焦后恢复", () => {
    vi.useFakeTimers();
    const root = document.createElement("div");
    document.body.appendChild(root);
    const onNext = vi.fn();
    renderHook(() =>
      useAutoPlay({
        enabled: () => true,
        interval: () => 1000,
        scrollNext: onNext,
        root: () => root,
      }),
    );
    flush();

    root.dispatchEvent(new Event("focusin"));
    flush();
    vi.advanceTimersByTime(3000);
    flush();
    expect(onNext).not.toHaveBeenCalled();

    root.dispatchEvent(new Event("focusout"));
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(onNext).toHaveBeenCalledTimes(1);
    root.remove();
  });

  it("页面隐藏时暂停，恢复可见后继续", () => {
    vi.useFakeTimers();
    const onNext = vi.fn();
    render(() => <Host enabled interval={1000} onNext={onNext} />);
    flush();

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    flush();
    vi.advanceTimersByTime(3000);
    expect(onNext).not.toHaveBeenCalled();

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("root 尚未挂载时不抛错", () => {
    vi.useFakeTimers();
    const onNext = vi.fn();
    renderHook(() =>
      useAutoPlay({
        enabled: () => true,
        interval: () => 1000,
        scrollNext: onNext,
        root: () => undefined,
      }),
    );
    flush();
    vi.advanceTimersByTime(1000);
    flush();

    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("reduced-motion 的 change 事件会暂停/恢复", () => {
    vi.useFakeTimers();
    let listener: (() => void) | undefined;
    let matches = false;
    vi.stubGlobal("matchMedia", (query: string) => ({
      get matches() {
        return matches;
      },
      media: query,
      addEventListener: (_: string, cb: () => void) => {
        listener = cb;
      },
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    }));
    const onNext = vi.fn();
    render(() => <Host enabled interval={1000} onNext={onNext} />);
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(onNext).toHaveBeenCalledTimes(1);

    matches = true;
    listener?.();
    flush();
    vi.advanceTimersByTime(3000);
    flush();
    expect(onNext).toHaveBeenCalledTimes(1);

    matches = false;
    listener?.();
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(onNext).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });

  it("prefers-reduced-motion 时不启动", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    }));
    const onNext = vi.fn();
    render(() => <Host enabled interval={1000} onNext={onNext} />);
    vi.advanceTimersByTime(5000);

    flush();

    expect(onNext).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("没有 matchMedia 时仍可运行", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", undefined);
    const onNext = vi.fn();
    render(() => <Host enabled interval={1000} onNext={onNext} />);
    vi.advanceTimersByTime(1000);
    flush();

    expect(onNext).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

describe("useAutoPlay", () => {
  it("enabled=false 时不启动定时器", () => {
    vi.useFakeTimers();
    const onNext = vi.fn();

    render(() => <Host enabled={false} onNext={onNext} />);
    vi.advanceTimersByTime(10_000);

    flush();

    expect(onNext).not.toHaveBeenCalled();
  });

  it("enabled=true 时每个 interval 推进一次", () => {
    vi.useFakeTimers();
    const onNext = vi.fn();

    render(() => <Host enabled interval={1000} onNext={onNext} />);

    vi.advanceTimersByTime(999);
    flush();
    expect(onNext).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    flush();
    expect(onNext).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    flush();
    expect(onNext).toHaveBeenCalledTimes(2);
  });

  it("使用传入的自定义间隔", () => {
    vi.useFakeTimers();
    const onNext = vi.fn();

    render(() => <Host enabled interval={400} onNext={onNext} />);

    vi.advanceTimersByTime(399);
    flush();
    expect(onNext).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    flush();
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("卸载后清理定时器，不再推进", () => {
    vi.useFakeTimers();
    const onNext = vi.fn();

    const { unmount } = render(() => (
      <Host enabled interval={1000} onNext={onNext} />
    ));
    vi.advanceTimersByTime(1000);
    flush();
    expect(onNext).toHaveBeenCalledTimes(1);

    unmount();
    vi.advanceTimersByTime(5000);

    flush();

    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
