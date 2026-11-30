import { fireEvent, render } from "@solidjs/testing-library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ToastViewport,
  type ToastViewportProps,
} from "~/components/toast/Toaster/ToastViewport";
import type { ToastT } from "~/components/toast/Toast/Toast.types";
import { flush } from "solid-js";

function toast(id: string, extra: Partial<ToastT> = {}): ToastT {
  return { id, title: id, ...extra };
}

/** jsdom 的 rAF 依赖真实帧时钟，同步化后 Toast 的 data-state 才可断言 */
function stubSyncRaf() {
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
}

function renderViewport(props: Partial<ToastViewportProps> = {}) {
  const onExpandChange = vi.fn();
  const onRemove = vi.fn();
  const result = render(() => (
    <ToastViewport
      position="bottom-right"
      toasts={[]}
      expanded={false}
      gap={14}
      ariaLabel="Notifications"
      onExpandChange={onExpandChange}
      onRemove={onRemove}
      {...props}
    />
  ));

  const viewport = () =>
    result.container.querySelector(
      '[data-slot="toaster-viewport"]',
    ) as HTMLElement;
  const toasts = () =>
    Array.from(
      result.container.querySelectorAll('[data-slot="toast"]'),
    ) as HTMLElement[];

  return { ...result, viewport, toasts, onExpandChange, onRemove };
}

beforeEach(() => {
  vi.useFakeTimers();
  stubSyncRaf();
});

describe("ToastViewport 语义与排布", () => {
  it("渲染 live region 语义与位置标记", () => {
    const { viewport } = renderViewport();

    flush();

    expect(viewport().tagName).toBe("OL");
    flush();
    expect(viewport()).toHaveAttribute("data-slot", "toaster-viewport");
    flush();
    expect(viewport()).toHaveAttribute("data-position", "bottom-right");
    flush();
    expect(viewport()).toHaveAttribute("aria-live", "polite");
    flush();
    expect(viewport()).toHaveAttribute("aria-relevant", "additions text");
    flush();
    expect(viewport()).toHaveAttribute("aria-atomic", "false");
    flush();
    expect(viewport()).toHaveAttribute("aria-label", "Notifications");
    flush();
    expect(viewport()).toHaveAttribute("tabindex", "-1");
  });

  it("底部视口使用 pb-safe", () => {
    const { viewport } = renderViewport();

    flush();

    expect(viewport()).toHaveClass("pb-safe");
    flush();
    expect(viewport()).not.toHaveClass("pt-safe");
  });

  it("顶部视口使用 pt-safe", () => {
    const { viewport } = renderViewport({ position: "top-center" });

    flush();

    expect(viewport()).toHaveClass("pt-safe");
    flush();
    expect(viewport()).not.toHaveClass("pb-safe");
  });

  it("收起时用 grid 叠放", () => {
    const { viewport } = renderViewport();

    flush();

    expect(viewport()).toHaveClass("grid");
  });

  it("展开时底部位置反向排列", () => {
    const { viewport } = renderViewport({ expanded: true });

    flush();

    expect(viewport()).toHaveClass("flex-col-reverse");
    flush();
    expect(viewport()).not.toHaveClass("grid");
  });

  it("展开时顶部位置正向排列", () => {
    const { viewport } = renderViewport({
      position: "top-center",
      expanded: true,
    });

    flush();

    expect(viewport()).toHaveClass("flex-col");
    flush();
    expect(viewport()).not.toHaveClass("flex-col-reverse");
  });

  it("gap 与 offset 写进样式，额外 style 追加", () => {
    const { viewport } = renderViewport({
      gap: 20,
      offset: 32,
      mobileOffset: 8,
      style: { "max-width": "420px" },
    });

    flush();

    expect(viewport().style.gap).toBe("20px");
    flush();
    expect(viewport().style.bottom).toBe("32px");
    flush();
    expect(viewport().style.getPropertyValue("--mobile-offset-bottom")).toBe(
      "8px",
    );
    flush();
    expect(viewport().style.maxWidth).toBe("420px");
  });

  it("悬停进入/离开时报告展开态变化", () => {
    const { viewport, onExpandChange } = renderViewport();

    fireEvent.mouseEnter(viewport());
    flush();
    expect(onExpandChange).toHaveBeenLastCalledWith(true);

    fireEvent.mouseLeave(viewport());
    flush();
    expect(onExpandChange).toHaveBeenLastCalledWith(false);
  });
});

describe("ToastViewport 逐条渲染", () => {
  it("按顺序渲染每条 toast", () => {
    const { toasts } = renderViewport({
      toasts: [toast("a"), toast("b")],
    });

    flush();

    expect(toasts().map((node) => node.dataset.type)).toEqual([
      "default",
      "default",
    ]);
    flush();
    expect(toasts()[0]).toHaveTextContent("a");
    flush();
    expect(toasts()[1]).toHaveTextContent("b");
  });

  it("closeButton 优先级：单条 > toastOptions > 根级", () => {
    const { toasts } = renderViewport({
      closeButton: true,
      toastOptions: { closeButton: true },
      toasts: [toast("a", { closeButton: false }), toast("b")],
    });

    flush();

    expect(toasts()[0].querySelector('[data-slot="toast-close"]')).toBeNull();
    flush();
    expect(
      toasts()[1].querySelector('[data-slot="toast-close"]'),
    ).not.toBeNull();
  });

  it("duration 优先级：单条 > toastOptions > 根级", () => {
    const { toasts } = renderViewport({
      duration: 5000,
      toastOptions: { duration: 1000 },
      toasts: [toast("a", { duration: 200 }), toast("b")],
    });

    vi.advanceTimersByTime(200);
    flush();
    expect(toasts()[0]).toHaveAttribute("data-state", "closed");
    flush();
    expect(toasts()[1]).toHaveAttribute("data-state", "open");
  });

  it("toastOptions.class 追加到每条 toast", () => {
    const { toasts } = renderViewport({
      toastOptions: { class: "option-class" },
      toasts: [toast("a")],
    });

    flush();

    expect(toasts()[0]).toHaveClass("option-class");
  });

  it("icons 映射按类型下发", () => {
    const { container } = renderViewport({
      icons: { success: <span data-icon="ok" /> },
      toasts: [toast("a", { type: "success" })],
    });

    flush();

    expect(container.querySelector('[data-icon="ok"]')).not.toBeNull();
  });

  it("richColors 作为默认值下发", () => {
    const { toasts } = renderViewport({
      richColors: true,
      toasts: [toast("a")],
    });

    flush();

    expect(toasts()[0]).toHaveAttribute("data-rich-colors", "true");
  });

  it("Toaster 级 variant 下发给每条 toast", () => {
    const { toasts } = renderViewport({
      variant: "semantic",
      toasts: [toast("a", { type: "success" })],
    });

    flush();

    expect(toasts()[0]).toHaveAttribute("data-variant", "semantic");
  });

  it("toastOptions.variant 优先于 Toaster 级 variant", () => {
    const { toasts } = renderViewport({
      variant: "semantic",
      toastOptions: { variant: "colored" },
      toasts: [toast("a", { type: "error" })],
    });

    flush();

    expect(toasts()[0]).toHaveAttribute("data-variant", "colored");
  });

  it("都没有指定时 variant 回落到默认 popover", () => {
    const { toasts } = renderViewport({
      toasts: [toast("a")],
    });

    flush();

    expect(toasts()[0]).toHaveAttribute("data-variant", "popover");
  });

  it("closeButtonAriaLabel 下发给关闭按钮", () => {
    const { toasts } = renderViewport({
      closeButton: true,
      toastOptions: { closeButtonAriaLabel: "关闭这条通知" },
      toasts: [toast("a")],
    });

    flush();

    expect(
      toasts()[0].querySelector('[data-slot="toast-close"]'),
    ).toHaveAccessibleName("关闭这条通知");
  });

  it("退场动画结束后用 onRemove 移除对应 id", () => {
    const { toasts, onRemove } = renderViewport({
      closeButton: true,
      toasts: [toast("a")],
    });

    fireEvent.click(
      toasts()[0].querySelector('[data-slot="toast-close"]') as HTMLElement,
    );
    vi.advanceTimersByTime(200);

    flush();

    expect(onRemove).toHaveBeenCalledWith("a");
  });
});

describe("ToastViewport - 操作按钮样式", () => {
  it("toastOptions 的 action/cancel 按钮样式下发到按钮", () => {
    const { container } = renderViewport({
      toasts: [
        toast("t1", {
          action: { label: "撤销", onClick: () => {} },
          cancel: { label: "取消", onClick: () => {} },
        }),
      ],
      toastOptions: {
        actionButtonStyle: { "min-width": "72px" },
        cancelButtonStyle: { "min-width": "64px" },
      },
    });

    flush();

    const action = container.querySelector(
      '[data-slot="toast-action"]',
    ) as HTMLElement;
    const cancel = container.querySelector(
      '[data-slot="toast-cancel"]',
    ) as HTMLElement;

    expect(action.style.minWidth).toBe("72px");
    expect(cancel.style.minWidth).toBe("64px");
  });
});
