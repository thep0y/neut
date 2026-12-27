import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EXIT_FALLBACK_MS,
  resolveExitWaitMs,
  usePresence,
} from "~/hooks/usePresence";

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

function animationEvent(
  element: HTMLElement,
  type: "animationstart" | "animationend",
  animationName: string,
) {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, "animationName", { value: animationName });
  element.dispatchEvent(event);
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

  it("关闭时忽略入场动画的 animationend，只认退场动画", () => {
    const element = document.createElement("div");
    const child = document.createElement("span");
    element.appendChild(child);
    element.getAnimations = () => [{} as Animation];
    const { result, setVisible } = setup({ visible: true, element });

    setVisible(false);
    flush();
    expect(result()).toBe(true);

    // 子元素的 animationstart 不能当成本元素的退场开始。
    animationEvent(child, "animationstart", "enter");
    // 入场动画在关闭前已经 start，关闭后才收到它的 end。
    animationEvent(element, "animationend", "enter");
    flush();
    expect(result()).toBe(true);

    animationEvent(element, "animationstart", "exit");
    // 已经有退场动画名后，别的动画 end 仍然要忽略。
    animationEvent(element, "animationend", "enter");
    flush();
    expect(result()).toBe(true);

    animationEvent(element, "animationend", "exit");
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

  it("animationend 被 preventDefault 时跳过卸载并取消兜底定时器", () => {
    const element = document.createElement("div");
    element.addEventListener("animationend", (event) => event.preventDefault());
    const { result, setVisible } = setup({ visible: true, element });

    setVisible(false);
    flush();
    element.dispatchEvent(
      new Event("animationend", { bubbles: true, cancelable: true }),
    );
    flush();
    expect(result()).toBe(true);

    vi.advanceTimersByTime(EXIT_FALLBACK_MS * 2);
    flush();
    expect(result()).toBe(true);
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

describe("resolveExitWaitMs", () => {
  function style(values: Partial<CSSStyleDeclaration>): void {
    vi.spyOn(window, "getComputedStyle").mockReturnValue(
      values as CSSStyleDeclaration,
    );
  }

  it("取 animation duration + delay 的最大值并加缓冲", () => {
    style({ animationDuration: "0.4s", animationDelay: "100ms" });

    expect(
      resolveExitWaitMs(document.createElement("div"), undefined, 300),
    ).toBe(550);
    vi.restoreAllMocks();
  });

  it("transition 模式读取 transition 时长", () => {
    style({ transitionDuration: "450ms", transitionDelay: "0s" });

    expect(
      resolveExitWaitMs(document.createElement("div"), "transition", 300),
    ).toBe(500);
    vi.restoreAllMocks();
  });

  it("animation-name:none 时即使有 duration 也回退兜底", () => {
    style({ animationName: "none", animationDuration: "1s" });

    expect(
      resolveExitWaitMs(document.createElement("div"), undefined, 300),
    ).toBe(300);
    vi.restoreAllMocks();
  });

  it("transition-property:none 时回退兜底", () => {
    style({ transitionProperty: "none", transitionDuration: "1s" });

    expect(
      resolveExitWaitMs(document.createElement("div"), "transition", 300),
    ).toBe(300);
    vi.restoreAllMocks();
  });

  it("无单位的时长视为无效", () => {
    style({ animationDuration: "100", animationDelay: "" });

    expect(
      resolveExitWaitMs(document.createElement("div"), undefined, 300),
    ).toBe(300);
    vi.restoreAllMocks();
  });

  it("多段时长取最长，无有效时长回退兜底", () => {
    style({ animationDuration: "100ms, 0.2s", animationDelay: "" });
    expect(
      resolveExitWaitMs(document.createElement("div"), "animation", 300),
    ).toBe(250);
    vi.restoreAllMocks();

    style({ animationDuration: "fast", animationDelay: "slow" });
    expect(
      resolveExitWaitMs(document.createElement("div"), "animation", 300),
    ).toBe(300);
    vi.restoreAllMocks();
  });

  it("效果里按元素动画时长等待", () => {
    const element = document.createElement("div");
    const { result, setVisible } = setup({ visible: true, element });
    flush();
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      animationDuration: "500ms",
      animationDelay: "",
    } as CSSStyleDeclaration);

    setVisible(false);
    flush();
    vi.advanceTimersByTime(500);
    flush();
    expect(result()).toBe(true);

    vi.advanceTimersByTime(50);
    flush();
    expect(result()).toBe(false);
    vi.restoreAllMocks();
  });
});
