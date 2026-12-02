import { renderHook } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MOBILE_BREAKPOINT,
  useIsMobile,
} from "~/components/sidebar/SidebarProvider/useIsMobile";
import { createRoot, flush, type Accessor } from "solid-js";

/**
 * `useIsMobile` 用 matchMedia 订阅断点：
 * - 初始值取自 query 的 matches；
 * - 断点跨越时靠 change 事件更新；
 * - 卸载时移除监听。
 *
 * matchMedia 是系统边界，这里用可控替身（TESTING.md §4.5）。
 */
type Listener = (event: MediaQueryListEvent) => void;

function stubMatchMedia(initialMatches: boolean) {
  const listeners = new Set<Listener>();
  const removeEventListener = vi.fn((_type: string, listener: Listener) => {
    listeners.delete(listener);
  });
  const media = {
    matches: initialMatches,
    media: "",
    addEventListener: (_type: string, listener: Listener) => {
      listeners.add(listener);
    },
    removeEventListener,
  };
  const matchMedia = vi.fn((query: string) => {
    media.media = query;
    return media as unknown as MediaQueryList;
  });
  vi.stubGlobal("matchMedia", matchMedia);
  return {
    matchMedia,
    removeEventListener,
    change(matches: boolean) {
      media.matches = matches;
      for (const listener of [...listeners]) {
        listener({ matches } as MediaQueryListEvent);
      }
    },
    listenerCount: () => listeners.size,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useIsMobile", () => {
  it("用 md 断点查询，并把初始 matches 作为当前值", () => {
    const media = stubMatchMedia(true);
    const { result } = renderHook(() => useIsMobile());

    flush();

    expect(media.matchMedia).toHaveBeenCalledWith(
      `(max-width: ${MOBILE_BREAKPOINT - 1}px)`,
    );
    flush();
    expect(result()).toBe(true);
  });

  it("初始不匹配时是 false", () => {
    stubMatchMedia(false);
    const { result } = renderHook(() => useIsMobile());

    flush();

    expect(result()).toBe(false);
  });

  it("断点跨越时跟随 change 事件更新", () => {
    const media = stubMatchMedia(false);
    const { result } = renderHook(() => useIsMobile());

    media.change(true);
    flush();
    expect(result()).toBe(true);

    media.change(false);
    flush();
    expect(result()).toBe(false);
  });

  it("卸载时移除监听", () => {
    const media = stubMatchMedia(false);
    const { cleanup } = renderHook(() => useIsMobile());
    flush();
    expect(media.listenerCount()).toBe(1);

    cleanup();

    flush();

    expect(media.listenerCount()).toBe(0);
    flush();
    expect(media.removeEventListener).toHaveBeenCalled();
  });
});

describe("useIsMobile - 能力缺失时的兜底", () => {
  it("环境没有 matchMedia 时返回 false（不抛错）", () => {
    // jsdom 的 setup 会补 matchMedia，这里显式抹掉模拟老环境/SSR 边界
    vi.stubGlobal("matchMedia", undefined);
    const { result } = renderHook(() => useIsMobile());

    flush();

    expect(result()).toBe(false);
  });

  it("没有 window 时返回 false（SSR 兜底）", () => {
    const original = globalThis.window;
    delete (globalThis as { window?: unknown }).window;
    try {
      const { result } = renderHook(() => useIsMobile());
      flush();
      expect(result()).toBe(false);
    } finally {
      vi.stubGlobal("window", original);
    }
  });
});

describe("useIsMobile - SSR/hydration 首帧", () => {
  it("首个 settle 前固定 false，settle 后才同步 matchMedia", () => {
    stubMatchMedia(true);
    let value!: Accessor<boolean>;
    let dispose!: () => void;

    createRoot((disposer) => {
      dispose = disposer;
      value = useIsMobile();
      // 首帧必须与 SSR 一致；移动端真值不能在这里提前出现。
      expect(value()).toBe(false);
    });

    // 真实组件里，onSettled 在渲染 settle 后写入真值；这里只验证首帧
    // 与 SSR 一致，避免移动端 hydration 分叉。
    dispose();
  });
});
