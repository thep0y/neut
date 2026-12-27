import { createRoot, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { useSelectScrollActive } from "~/components/select/SelectContent/useSelectScrollActive";

describe("useSelectScrollActive", () => {
  it("高亮值没有对应 DOM 选项时静默返回", () => {
    const el = document.createElement("div");
    el.innerHTML = '<div data-value="apple"></div>';
    document.body.appendChild(el);

    expect(() => {
      createRoot((dispose) => {
        useSelectScrollActive(
          { activeValue: () => "missing" } as never,
          () => el,
        );
        flush();
        dispose();
      });
    }).not.toThrow();

    el.remove();
  });

  it("高亮值为 0 时仍滚动到可见区域", () => {
    const el = document.createElement("div");
    el.innerHTML = '<div data-value="0"></div>';
    const option = el.querySelector<HTMLElement>('[data-value="0"]')!;
    Object.defineProperty(option, "offsetTop", {
      value: 50,
      configurable: true,
    });
    Object.defineProperty(option, "offsetHeight", {
      value: 10,
      configurable: true,
    });
    Object.defineProperty(el, "clientHeight", {
      value: 20,
      configurable: true,
    });

    createRoot((dispose) => {
      useSelectScrollActive({ activeValue: () => 0 } as never, () => el);
      flush();
      dispose();
    });

    expect(el.scrollTop).toBe(40);
  });

  it("activeValue 为 undefined 或内容未挂载时静默返回", () => {
    const el = document.createElement("div");
    el.scrollTop = 5;

    createRoot((dispose) => {
      useSelectScrollActive(
        { activeValue: () => undefined } as never,
        () => el,
      );
      useSelectScrollActive(
        { activeValue: () => "apple" } as never,
        () => undefined,
      );
      flush();
      dispose();
    });

    expect(el.scrollTop).toBe(5);
  });
});
