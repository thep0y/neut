import { renderHook } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { useScrollLock } from "~/hooks/useScrollLock";

// 与 useScrollLock.test.ts 的 freshModule 模式互补：这里静态导入模块，
// 确保新增的引用计数分支在 V8 覆盖率中可被统计（freshModule 会重复实例化模块）。
describe("useScrollLock 静态导入分支", () => {
  afterEach(() => {
    document.documentElement.style.cssText = "";
    document.body.style.cssText = "";
    document.body.innerHTML = "";
  });

  it("相同 allowedSelector 多重持锁时按引用计数保留到最后一层释放", () => {
    const container = document.createElement("div");
    container.className = "shared-scroll";
    const inner = document.createElement("span");
    container.appendChild(inner);
    document.body.appendChild(container);

    const first = renderHook(() =>
      useScrollLock(() => true, { allowedSelector: ".shared-scroll" }),
    );
    const second = renderHook(() =>
      useScrollLock(() => true, { allowedSelector: ".shared-scroll" }),
    );
    flush();

    const before = new Event("wheel", { cancelable: true });
    Object.defineProperty(before, "target", { value: inner });
    document.dispatchEvent(before);
    expect(before.defaultPrevented).toBe(false);

    first.cleanup();
    flush();

    const afterFirst = new Event("wheel", { cancelable: true });
    Object.defineProperty(afterFirst, "target", { value: inner });
    document.dispatchEvent(afterFirst);
    expect(afterFirst.defaultPrevented).toBe(false);

    second.cleanup();
    flush();
  });

  it("锁滚动期间嵌套浮层内容无需登记 selector 也放行", () => {
    const nested = document.createElement("div");
    nested.setAttribute("data-slot", "popover-content");
    const inner = document.createElement("span");
    nested.appendChild(inner);
    document.body.appendChild(nested);

    const { cleanup } = renderHook(() =>
      useScrollLock(() => true, {
        allowedSelector: '[data-slot="dialog-content"]',
      }),
    );
    flush();

    const event = new Event("wheel", { cancelable: true });
    Object.defineProperty(event, "target", { value: inner });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);

    cleanup();
    flush();
  });

  it("不传 allowedSelector 时拦截普通元素与非 Element 事件源", () => {
    const outside = document.createElement("div");
    document.body.appendChild(outside);
    const { cleanup } = renderHook(() => useScrollLock(() => true));
    flush();

    const wheelEvent = new Event("wheel", { cancelable: true });
    Object.defineProperty(wheelEvent, "target", { value: outside });
    document.dispatchEvent(wheelEvent);
    expect(wheelEvent.defaultPrevented).toBe(true);

    const documentEvent = new Event("wheel", { cancelable: true });
    document.dispatchEvent(documentEvent);
    expect(documentEvent.defaultPrevented).toBe(true);

    cleanup();
    flush();
  });
});
