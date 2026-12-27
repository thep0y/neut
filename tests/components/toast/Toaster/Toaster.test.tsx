import { render } from "@solidjs/testing-library";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "~/components/toast/Toaster/Toaster";
import {
  createToastStore,
  removeToast,
  toast as toastApi,
} from "~/components/toast/state/toast";
import type { ExternalToast } from "~/components/toast/Toast/Toast.types";
import { flush } from "solid-js";

function addToast(message: string, options: ExternalToast = {}) {
  return toastApi(message, options);
}

function viewports() {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[data-slot="toaster-viewport"]'),
  );
}

function renderedToasts() {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[data-slot="toast"]'),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  // 同步 rAF：让 Toast 的 data-state 在断言前就稳定为 open（见 Toast.test.tsx 的说明）
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  document.documentElement.removeAttribute("dir");
});

afterEach(() => {
  for (const item of [...toastApi.getToasts()]) removeToast(item.id);
});

describe("Toaster 容器", () => {
  it("store prop 渲染独立实例，不读全局单例", () => {
    const store = createToastStore();
    store.createToast({ message: "请求内 toast" });

    render(() => <Toaster store={store} />);
    flush();

    expect(renderedToasts()).toHaveLength(1);
    expect(renderedToasts()[0]).toHaveTextContent("请求内 toast");
    expect(toastApi.getToasts()).toEqual([]);
  });

  it("挂到 body 上并渲染带 live region 语义的视口", () => {
    addToast("已保存");

    render(() => <Toaster />);

    const toaster = document.querySelector('[data-slot="toaster"]');
    flush();
    expect(toaster).not.toBeNull();

    const [viewport] = viewports();
    flush();
    expect(viewport.tagName).toBe("OL");
    flush();
    expect(viewport).toHaveAttribute("aria-live", "polite");
    flush();
    expect(viewport).toHaveAttribute("aria-relevant", "additions text");
    flush();
    expect(viewport).toHaveAttribute("aria-atomic", "false");
    flush();
    expect(viewport).toHaveAttribute("aria-label", "Notifications");
    flush();
    expect(viewport).toHaveAttribute("tabindex", "-1");
    flush();
    expect(viewport).toHaveAttribute("data-position", "bottom-right");
  });

  it("没有 toast 时也保留空的 live region", () => {
    render(() => <Toaster />);

    flush();

    // live region 必须在第一条 toast 之前就存在，否则读屏不会播报第一次新增。
    expect(viewports()).toHaveLength(1);
    expect(viewports()[0]).toHaveAttribute("aria-live", "polite");
    expect(viewports()[0]?.children).toHaveLength(0);
  });

  it("containerAriaLabel 可自定义，customAriaLabel 优先", () => {
    addToast("已保存");

    const { unmount } = render(() => <Toaster containerAriaLabel="通知中心" />);
    flush();
    expect(viewports()[0]).toHaveAttribute("aria-label", "通知中心");
    unmount();

    render(() => (
      <Toaster containerAriaLabel="通知中心" customAriaLabel="自定义通知" />
    ));
    flush();
    expect(viewports()[0]).toHaveAttribute("aria-label", "自定义通知");
  });

  it("dir 为具体值时直接使用", () => {
    addToast("已保存");

    render(() => <Toaster dir="rtl" />);

    flush();

    expect(document.querySelector('[data-slot="toaster"]')).toHaveAttribute(
      "dir",
      "rtl",
    );
  });

  it("未显式 dir 时挂载后读取文档方向", () => {
    document.documentElement.setAttribute("dir", "rtl");
    addToast("已保存");

    render(() => <Toaster />);
    flush();

    expect(document.querySelector('[data-slot="toaster"]')).toHaveAttribute(
      "dir",
      "rtl",
    );
  });

  it("dir=auto 时回退到文档方向", () => {
    addToast("已保存");

    render(() => <Toaster dir="auto" />);

    flush();

    expect(document.querySelector('[data-slot="toaster"]')).toHaveAttribute(
      "dir",
      "ltr",
    );
  });
});

describe("Toaster 选择与展开", () => {
  it("默认只渲染最近的三条", () => {
    for (const message of ["一", "二", "三", "四"]) addToast(message);

    render(() => <Toaster />);

    flush();

    expect(renderedToasts()).toHaveLength(3);
  });

  it("visibleToasts 可调整上限", () => {
    for (const message of ["一", "二", "三", "四"]) addToast(message);

    render(() => <Toaster visibleToasts={2} />);

    flush();

    expect(renderedToasts()).toHaveLength(2);
  });

  it("expand 置位时渲染全部并直接使用展开布局", () => {
    for (const message of ["一", "二", "三", "四"]) addToast(message);

    render(() => <Toaster expand />);
    const [viewport] = viewports();

    flush();

    expect(viewport).toHaveClass("flex-col-reverse");
    flush();
    expect(renderedToasts()).toHaveLength(4);
  });

  it("鼠标移入时同时展开布局并渲染全部，移出后收起", () => {
    for (const message of ["一", "二", "三", "四"]) addToast(message);

    render(() => <Toaster />);
    const [viewport] = viewports();
    flush();
    expect(renderedToasts()).toHaveLength(3);

    viewport.dispatchEvent(new MouseEvent("mouseenter"));
    flush();
    expect(viewport).toHaveClass("flex-col-reverse");
    flush();
    expect(renderedToasts()).toHaveLength(4);

    viewport.dispatchEvent(new MouseEvent("mouseleave"));
    flush();
    expect(viewport).toHaveClass("grid");
    flush();
    expect(renderedToasts()).toHaveLength(3);
  });

  it("收起时用 grid 叠放，展开时按位置改成正向/反向 flex 排列", () => {
    addToast("一");
    render(() => <Toaster />);
    const [bottomViewport] = viewports();

    flush();

    expect(bottomViewport).toHaveClass("grid");

    bottomViewport.dispatchEvent(new MouseEvent("mouseenter"));
    flush();
    expect(bottomViewport).toHaveClass("flex-col-reverse");
  });

  it("顶部位置展开时用正向 flex 排列", () => {
    addToast("一");
    render(() => <Toaster position="top-center" />);
    const [viewport] = viewports();

    viewport.dispatchEvent(new MouseEvent("mouseenter"));

    flush();

    expect(viewport).toHaveClass("flex-col");
    flush();
    expect(viewport).not.toHaveClass("flex-col-reverse");
  });

  it("alt+T 热键展开、Escape 收起", () => {
    addToast("一");

    render(() => <Toaster />);
    const [viewport] = viewports();
    flush();
    expect(viewport).toHaveClass("grid");

    document.dispatchEvent(
      new KeyboardEvent("keydown", { altKey: true, code: "KeyT" }),
    );
    flush();
    expect(viewport).toHaveClass("flex-col-reverse");

    document.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }));
    flush();
    expect(viewport).toHaveClass("grid");
  });
});

describe("Toaster 多视口与归属", () => {
  it("toast 自带位置时各自成组", () => {
    addToast("默认位置");
    addToast("左上", { position: "top-left" });

    render(() => <Toaster />);

    flush();

    expect(viewports().map((node) => node.dataset.position)).toEqual([
      "bottom-right",
      "top-left",
    ]);
  });

  it("id 只渲染归属该 Toaster 的 toast", () => {
    addToast("无归属");
    addToast("面板", { toasterId: "panel" });

    render(() => <Toaster id="panel" />);

    flush();

    expect(renderedToasts()).toHaveLength(1);
    flush();
    expect(renderedToasts()[0]).toHaveTextContent("面板");
  });

  it("未指定 id 时不渲染有归属的 toast", () => {
    addToast("无归属");
    addToast("面板", { toasterId: "panel" });

    render(() => <Toaster />);

    flush();

    expect(renderedToasts()).toHaveLength(1);
    flush();
    expect(renderedToasts()[0]).toHaveTextContent("无归属");
  });
});

describe("Toaster 配置下发", () => {
  it("offset 与 gap 写进视口样式", () => {
    addToast("一");

    render(() => <Toaster offset={32} mobileOffset={8} gap={20} />);

    const [viewport] = viewports();
    flush();
    expect(viewport.style.bottom).toBe("32px");
    flush();
    expect(viewport.style.gap).toBe("20px");
    flush();
    expect(viewport.style.getPropertyValue("--mobile-offset-bottom")).toBe(
      "8px",
    );
  });

  it("style 追加到视口样式", () => {
    addToast("一");

    render(() => <Toaster style={{ "max-width": "420px" }} />);

    flush();

    expect(viewports()[0].style.maxWidth).toBe("420px");
  });

  it("toastOptions.closeButton 作为默认开启关闭按钮", () => {
    addToast("一");

    render(() => <Toaster toastOptions={{ closeButton: true }} />);

    flush();

    expect(document.querySelector('[data-slot="toast-close"]')).not.toBeNull();
  });

  it("根级 closeButton 是更低优先级的兜底", () => {
    addToast("一");

    render(() => <Toaster closeButton />);

    flush();

    expect(document.querySelector('[data-slot="toast-close"]')).not.toBeNull();
  });

  it("单条 toast 的 closeButton 优先于 Toaster 配置", () => {
    addToast("一", { closeButton: false });

    render(() => <Toaster closeButton />);

    flush();

    expect(document.querySelector('[data-slot="toast-close"]')).toBeNull();
  });

  it("toastOptions.class 追加到每条 toast", () => {
    addToast("一");

    render(() => <Toaster toastOptions={{ class: "toaster-option-class" }} />);

    flush();

    expect(renderedToasts()[0]).toHaveClass("toaster-option-class");
  });

  it("toastOptions.style / classes / descriptionClass 下发给单条 toast", () => {
    addToast("一", { description: "说明" });

    render(() => (
      <Toaster
        toastOptions={{
          style: { "max-width": "300px" },
          classes: { toast: "opt-toast", description: "opt-desc" },
          descriptionClass: "opt-description-extra",
        }}
      />
    ));

    flush();
    const [element] = renderedToasts();
    expect(element.style.maxWidth).toBe("300px");
    flush();
    expect(element).toHaveClass("opt-toast");
    flush();
    expect(
      element.querySelector('[data-slot="toast-description"]'),
    ).toHaveClass("opt-desc", "opt-description-extra");
  });

  it("Toaster.class 作用在根容器上", () => {
    addToast("一");

    render(() => <Toaster class="root-extra" />);

    flush();

    expect(document.querySelector('[data-slot="toaster"]')).toHaveClass(
      "root-extra",
    );
  });

  it("Toaster.invert 下发到每条 toast", () => {
    addToast("一");

    render(() => <Toaster invert />);

    flush();

    expect(renderedToasts()[0]).toHaveAttribute("data-invert");
    flush();
    expect(document.querySelector('[data-slot="toaster"]')).toHaveAttribute(
      "data-invert",
    );
  });

  it("swipeDirections 缺省时按位置推导（bottom-right → bottom/right）", () => {
    addToast("一");

    render(() => <Toaster position="bottom-right" />);

    flush();
    const [element] = renderedToasts();
    // 向上滑（top）不在默认方向里：不关闭
    const down = new MouseEvent("pointerdown", {
      bubbles: true,
      button: 0,
      clientX: 0,
      clientY: 100,
    });
    Object.defineProperty(down, "pointerId", { value: 1 });
    element.dispatchEvent(down);
    const move = new MouseEvent("pointermove", {
      bubbles: true,
      clientX: 0,
      clientY: 40,
    });
    Object.defineProperty(move, "pointerId", { value: 1 });
    window.dispatchEvent(move);
    const up = new MouseEvent("pointerup", {
      bubbles: true,
      clientX: 0,
      clientY: 40,
    });
    Object.defineProperty(up, "pointerId", { value: 1 });
    window.dispatchEvent(up);
    flush();
    vi.advanceTimersByTime(200);
    flush();

    expect(renderedToasts()).toHaveLength(1);
  });

  it("toastOptions.closeButtonAriaLabel 下发给关闭按钮", () => {
    addToast("一");

    render(() => (
      <Toaster
        closeButton
        toastOptions={{ closeButtonAriaLabel: "关闭这条通知" }}
      />
    ));

    flush();

    expect(
      document.querySelector('[data-slot="toast-close"]'),
    ).toHaveAccessibleName("关闭这条通知");
  });

  it("toastOptions.duration 作为自动关闭兜底", () => {
    addToast("一");

    render(() => <Toaster toastOptions={{ duration: 1000 }} />);
    flush();
    expect(renderedToasts()[0]).toHaveAttribute("data-state", "open");

    vi.advanceTimersByTime(1000);
    flush();
    expect(renderedToasts()[0]).toHaveAttribute("data-state", "closed");
  });

  it("toastOptions.duration 优先于根级 duration", () => {
    addToast("一");

    render(() => <Toaster duration={500} toastOptions={{ duration: 1000 }} />);

    vi.advanceTimersByTime(500);
    flush();
    expect(renderedToasts()[0]).toHaveAttribute("data-state", "open");

    vi.advanceTimersByTime(500);
    flush();
    expect(renderedToasts()[0]).toHaveAttribute("data-state", "closed");
  });

  it("单条 toast 的 duration 优先于 Toaster 配置", () => {
    addToast("一", { duration: 200 });

    render(() => <Toaster duration={5000} />);

    vi.advanceTimersByTime(200);
    flush();
    expect(renderedToasts()[0]).toHaveAttribute("data-state", "closed");
  });

  it("richColors 作为默认值下发给 toast", () => {
    addToast("一");

    render(() => <Toaster richColors />);

    flush();

    expect(renderedToasts()[0]).toHaveAttribute("data-rich-colors", "");
  });

  it("根级 variant 下发给 toast", () => {
    toastApi.success("一");

    render(() => <Toaster variant="colored" />);

    flush();

    expect(renderedToasts()[0]).toHaveAttribute("data-variant", "colored");
    flush();
    expect(renderedToasts()[0]).toHaveClass("bg-success");
  });

  it("toastOptions.variant 优先于根级 variant", () => {
    toastApi.success("一");

    render(() => (
      <Toaster variant="colored" toastOptions={{ variant: "popover" }} />
    ));

    flush();

    expect(renderedToasts()[0]).toHaveAttribute("data-variant", "popover");
  });

  it("单条 toast 的 variant 优先于根级配置", () => {
    toastApi.success("一", { variant: "semantic" });

    render(() => <Toaster variant="colored" />);

    flush();

    expect(renderedToasts()[0]).toHaveAttribute("data-variant", "semantic");
  });

  it("icons 按类型下发给 toast", () => {
    toastApi.success("一");

    render(() => <Toaster icons={{ success: <span data-icon="ok" /> }} />);

    flush();

    expect(document.querySelector('[data-icon="ok"]')).not.toBeNull();
  });

  it("toastOptions.classes 下发到 icon / action / cancel / close 子部件", () => {
    toastApi.success("一", {
      action: { label: "撤销", onClick: () => {} },
      cancel: { label: "取消", onClick: () => {} },
    });

    render(() => (
      <Toaster
        closeButton
        toastOptions={{
          classes: {
            icon: "opt-icon",
            actionButton: "opt-action",
            cancelButton: "opt-cancel",
            closeButton: "opt-close",
          },
        }}
      />
    ));
    flush();

    expect(document.querySelector('[data-slot="toast-icon"]')).toHaveClass(
      "opt-icon",
    );
    expect(document.querySelector('[data-slot="toast-action"]')).toHaveClass(
      "opt-action",
    );
    expect(document.querySelector('[data-slot="toast-cancel"]')).toHaveClass(
      "opt-cancel",
    );
    expect(document.querySelector('[data-slot="toast-close"]')).toHaveClass(
      "opt-close",
    );
  });

  it("icons.close 可替换关闭按钮图标", () => {
    addToast("一");

    render(() => (
      <Toaster
        closeButton
        icons={{ close: <span data-icon="close-custom" /> }}
      />
    ));
    flush();

    expect(
      document.querySelector(
        '[data-slot="toast-close"] [data-icon="close-custom"]',
      ),
    ).not.toBeNull();
  });

  it("显式 undefined 的 position / hotkey / visibleToasts / gap / ariaLabel 回落到默认值", () => {
    for (const message of ["一", "二", "三", "四"]) addToast(message);

    render(() => (
      <Toaster
        position={undefined}
        hotkey={undefined}
        visibleToasts={undefined}
        gap={undefined}
        containerAriaLabel={undefined}
      />
    ));
    const [viewport] = viewports();
    flush();

    expect(viewport).toHaveAttribute("data-position", "bottom-right");
    expect(viewport.style.gap).toBe("14px");
    expect(viewport).toHaveAttribute("aria-label", "Notifications");
    expect(renderedToasts()).toHaveLength(3);

    document.dispatchEvent(
      new KeyboardEvent("keydown", { altKey: true, code: "KeyT" }),
    );
    flush();
    expect(viewport).toHaveClass("flex-col-reverse");
    expect(renderedToasts()).toHaveLength(4);
  });
});
