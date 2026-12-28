import { fireEvent, renderHook } from "@solidjs/testing-library";
import { createRoot, createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

/**
 * `useEscapeLayer` 用模块级栈保存当前打开的层，状态会在测试之间残留。
 * 每个用例 `resetModules()` 后重新 import，拿到干净的栈实例。
 */
async function freshModule() {
  vi.resetModules();
  return import("~/hooks/useEscapeLayer");
}

describe("useEscapeLayer", () => {
  it("只有栈顶层收到 Escape", async () => {
    const { useEscapeLayer } = await freshModule();
    const parent = vi.fn();
    const child = vi.fn();

    const parentLayer = renderHook(() =>
      useEscapeLayer({ enabled: () => true, onEscape: parent }),
    );
    const childLayer = renderHook(() =>
      useEscapeLayer({ enabled: () => true, onEscape: child }),
    );

    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(child).toHaveBeenCalledTimes(1);
    flush();
    expect(parent).not.toHaveBeenCalled();

    childLayer.cleanup();
    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(parent).toHaveBeenCalledTimes(1);

    parentLayer.cleanup();
  });

  it("enabled 切换时入栈/出栈", async () => {
    const { useEscapeLayer } = await freshModule();
    const onEscape = vi.fn();
    const [enabled, setEnabled] = createSignal(false);

    const layer = renderHook(() => useEscapeLayer({ enabled, onEscape }));

    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(onEscape).not.toHaveBeenCalled();

    setEnabled(true);

    flush();
    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(onEscape).toHaveBeenCalledTimes(1);

    setEnabled(false);

    flush();
    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(onEscape).toHaveBeenCalledTimes(1);

    layer.cleanup();
  });

  it("输入法组合中的 Escape 不处理", async () => {
    const { useEscapeLayer } = await freshModule();
    const onEscape = vi.fn();
    const layer = renderHook(() =>
      useEscapeLayer({ enabled: () => true, onEscape }),
    );

    fireEvent.keyDown(document, { key: "Escape", isComposing: true });

    flush();

    expect(onEscape).not.toHaveBeenCalled();
    layer.cleanup();
  });

  it("SSR 没有 document 时不注册监听也不抛错", async () => {
    const { useEscapeLayer } = await freshModule();
    const originalDocument = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: undefined,
    });
    try {
      await new Promise<void>((resolve) => {
        createRoot((dispose) => {
          flush();
          expect(() =>
            useEscapeLayer({ enabled: () => true, onEscape: () => {} }),
          ).not.toThrow();
          queueMicrotask(() => {
            dispose();
            resolve();
          });
        });
      });
    } finally {
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: originalDocument,
      });
    }
  });

  it("已被 preventDefault 的 Escape 不处理", async () => {
    const { useEscapeLayer } = await freshModule();
    const onEscape = vi.fn();
    const layer = renderHook(() =>
      useEscapeLayer({ enabled: () => true, onEscape }),
    );

    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    event.preventDefault();
    document.dispatchEvent(event);

    flush();

    expect(onEscape).not.toHaveBeenCalled();
    layer.cleanup();
  });
});

describe("hasOpenEscapeLayer", () => {
  it("没有打开的层时返回 false，入栈后返回 true，全部出栈后恢复 false", async () => {
    const { useEscapeLayer, hasOpenEscapeLayer } = await freshModule();
    expect(hasOpenEscapeLayer()).toBe(false);

    const outer = renderHook(() =>
      useEscapeLayer({ enabled: () => true, onEscape: () => {} }),
    );
    flush();
    expect(hasOpenEscapeLayer()).toBe(true);

    const inner = renderHook(() =>
      useEscapeLayer({ enabled: () => true, onEscape: () => {} }),
    );
    flush();
    expect(hasOpenEscapeLayer()).toBe(true);

    // 关掉内层后外层仍在，查询必须保持 true，直到最后一层也出栈。
    outer.cleanup();
    flush();
    expect(hasOpenEscapeLayer()).toBe(true);

    inner.cleanup();
    flush();
    expect(hasOpenEscapeLayer()).toBe(false);
  });

  it("enabled 为 false 的层不计入查询，切换为 true 后才返回 true", async () => {
    const { useEscapeLayer, hasOpenEscapeLayer } = await freshModule();
    const [enabled, setEnabled] = createSignal(false);
    const layer = renderHook(() =>
      useEscapeLayer({ enabled, onEscape: () => {} }),
    );
    flush();

    expect(hasOpenEscapeLayer()).toBe(false);

    setEnabled(true);
    flush();
    expect(hasOpenEscapeLayer()).toBe(true);

    setEnabled(false);
    flush();
    expect(hasOpenEscapeLayer()).toBe(false);
    layer.cleanup();
  });
});
