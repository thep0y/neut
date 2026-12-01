import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EXIT_FALLBACK_MS,
  usePresence,
} from "~/components/tooltip/TooltipContent/usePresence";

function setup(
  initial: {
    visible?: boolean;
    element?: HTMLElement | undefined;
    waitFor?: "animation" | "transition";
    skipWhenNoAnimation?: boolean;
  } = {},
) {
  const [visible, setVisible] = createSignal(initial.visible ?? false);
  const [suppressExitAnimation, setSuppressExitAnimation] = createSignal(false);
  const clearSuppressExitAnimation = vi.fn(() =>
    setSuppressExitAnimation(false),
  );
  const element =
    "element" in initial ? initial.element : document.createElement("div");
  const [target, setTarget] = createSignal<HTMLElement | undefined>(element);

  const hook = renderHook(() =>
    usePresence({
      visible,
      element: target,
      suppressExitAnimation,
      clearSuppressExitAnimation,
      waitFor: initial.waitFor,
      skipWhenNoAnimation: initial.skipWhenNoAnimation,
    }),
  );

  return {
    ...hook,
    setVisible,
    setTarget,
    setSuppressExitAnimation,
    clearSuppressExitAnimation,
  };
}

function animationEnd(element: HTMLElement) {
  element.dispatchEvent(new Event("animationend", { bubbles: true }));
}

function transitionEnd(element: HTMLElement) {
  element.dispatchEvent(new Event("transitionend", { bubbles: true }));
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("usePresence 进入", () => {
  it("初始可见时 mounted 为 true", () => {
    const { result } = setup({ visible: true });

    flush();

    expect(result()).toBe(true);
  });

  it("初始不可见时 mounted 为 false", () => {
    const { result } = setup();

    flush();

    expect(result()).toBe(false);
  });

  it("从不可见变为可见时挂载", () => {
    const { result, setVisible } = setup();

    setVisible(true);

    flush();

    expect(result()).toBe(true);
  });

  it("默认兜底延迟是 300ms", () => {
    flush();
    expect(EXIT_FALLBACK_MS).toBe(300);
  });
});

describe("usePresence 退场", () => {
  it("可见变不可见时保持挂载，等元素自身 animationend 才卸载", () => {
    const element = document.createElement("div");
    const { result, setVisible } = setup({ visible: true, element });

    setVisible(false);
    flush();
    expect(result()).toBe(true);

    animationEnd(element);
    flush();
    expect(result()).toBe(false);
  });

  it("忽略子元素冒泡上来的 animationend", () => {
    const element = document.createElement("div");
    const child = document.createElement("span");
    element.appendChild(child);
    const { result, setVisible } = setup({ visible: true, element });

    setVisible(false);
    flush();
    animationEnd(child);

    flush();

    expect(result()).toBe(true);

    animationEnd(element);
    flush();
    expect(result()).toBe(false);
  });

  it("没有动画时由兜底定时器卸载", () => {
    const element = document.createElement("div");
    const { result, setVisible } = setup({ visible: true, element });

    setVisible(false);
    flush();
    vi.advanceTimersByTime(EXIT_FALLBACK_MS - 1);
    flush();
    expect(result()).toBe(true);

    vi.advanceTimersByTime(1);
    flush();
    expect(result()).toBe(false);
  });

  it("被抢占时跳过退场动画立即卸载", () => {
    const element = document.createElement("div");
    const {
      result,
      setVisible,
      setSuppressExitAnimation,
      clearSuppressExitAnimation,
    } = setup({ visible: true, element });
    setSuppressExitAnimation(true);

    setVisible(false);

    flush();

    expect(clearSuppressExitAnimation).toHaveBeenCalled();
    flush();
    expect(result()).toBe(false);
  });

  it("抢占标记只消费一次，下一次关闭仍播退场动画", () => {
    const element = document.createElement("div");
    const {
      result,
      setVisible,
      setSuppressExitAnimation,
      clearSuppressExitAnimation,
    } = setup({ visible: true, element });
    setSuppressExitAnimation(true);

    setVisible(false);
    flush();
    expect(result()).toBe(false);
    expect(clearSuppressExitAnimation).toHaveBeenCalledTimes(1);

    // 重新打开再正常关闭：suppress 已被消费，不应再跳过退场
    setVisible(true);
    flush();
    expect(result()).toBe(true);

    setVisible(false);
    flush();
    expect(result()).toBe(true);

    animationEnd(element);
    flush();
    expect(result()).toBe(false);
  });

  it("之前就不可见且没有元素时保持卸载", () => {
    const { result } = setup({ element: undefined });

    flush();

    expect(result()).toBe(false);
  });

  it("退场过程中元素被清空时不报错（仍等兜底）", () => {
    const element = document.createElement("div");
    const { result, setVisible, setTarget } = setup({ visible: true, element });

    setVisible(false);
    setTarget(undefined);

    flush();

    expect(() => vi.advanceTimersByTime(EXIT_FALLBACK_MS)).not.toThrow();
    flush();
    expect(result()).toBe(false);
  });
});

describe("usePresence waitFor=transition", () => {
  it("等待 transitionend 而不是 animationend", () => {
    const element = document.createElement("div");
    const { result, setVisible } = setup({
      visible: true,
      element,
      waitFor: "transition",
    });
    flush();

    setVisible(false);
    flush();
    animationEnd(element);
    flush();
    expect(result()).toBe(true);

    transitionEnd(element);
    flush();
    expect(result()).toBe(false);
  });

  it("transitionProperty=none 也视为没有退场动画", () => {
    const element = document.createElement("div");
    const { result, setVisible } = setup({
      visible: true,
      element,
      waitFor: "transition",
      skipWhenNoAnimation: true,
    });
    flush();
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      transitionDuration: "1s",
      transitionProperty: "none",
    } as CSSStyleDeclaration);

    setVisible(false);
    flush();

    expect(result()).toBe(false);
    vi.restoreAllMocks();
  });

  it("skipWhenNoAnimation 按 transitionDuration 判断", () => {
    const element = document.createElement("div");
    element.getBoundingClientRect = () =>
      ({ width: 10, height: 10 }) as DOMRect;
    const { result, setVisible } = setup({
      visible: true,
      element,
      waitFor: "transition",
      skipWhenNoAnimation: true,
    });
    flush();
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      transitionDuration: "0s",
      transitionProperty: "none",
    } as CSSStyleDeclaration);

    setVisible(false);
    flush();

    expect(result()).toBe(false);
    vi.restoreAllMocks();
  });
});
