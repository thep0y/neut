import { fireEvent, render } from "@solidjs/testing-library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toast } from "~/components/toast/Toast/Toast";
import type { ToastProps, ToastT } from "~/components/toast/Toast/Toast.types";
import { flush } from "solid-js";

/**
 * `requestAnimationFrame` 在 jsdom 里依赖真实帧时钟，用例无法等到"确定的某一帧"。
 * 默认替换为同步实现，让"挂载后置 data-state=open"这条分支可断言；
 * 需要观察初始 closed 的用例再单独换成"手动触发"的实现（见 TESTING.md §4.5）。
 */
function stubSyncRaf() {
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
}

function renderToast(
  props: Partial<ToastProps> = {},
  toast: Partial<ToastT> = {},
) {
  const onRemove = vi.fn();
  const result = render(() => (
    <Toast
      toast={{ id: "t1", title: "已保存", ...toast }}
      closeButton={false}
      onRemove={onRemove}
      index={0}
      total={1}
      expanded={false}
      position="bottom-right"
      gap={14}
      {...props}
    />
  ));

  const element = () =>
    result.container.querySelector('[data-slot="toast"]') as HTMLElement;

  return { ...result, onRemove, element };
}

beforeEach(() => {
  vi.useFakeTimers();
  stubSyncRaf();
});

describe("Toast 渲染", () => {
  it("hover / focus 暂停事件接线可用，且释放后自动关闭继续", () => {
    const { element } = renderToast({}, { duration: 1000 });
    flush();

    fireEvent.pointerEnter(element());
    fireEvent.focusIn(element());
    vi.advanceTimersByTime(5000);
    flush();
    // 两个暂停源都未释放：仍未触发关闭（onRemove 不在此断言，靠 data-state 观察）。
    expect(element()).toHaveAttribute("data-state", "open");

    fireEvent.pointerLeave(element());
    fireEvent.focusOut(element());
    vi.advanceTimersByTime(1000);
    flush();

    expect(element()).toHaveAttribute("data-state", "closed");
  });

  it("渲染 data-slot / data-type / data-state 契约属性", () => {
    const { element } = renderToast({}, { type: "success" });

    flush();

    expect(element()).toHaveAttribute("data-slot", "toast");
    flush();
    expect(element()).toHaveAttribute("data-type", "success");
    flush();
    expect(element()).toHaveAttribute("data-state", "open");
  });

  it("未指定 type 时回退到 default", () => {
    const { element } = renderToast();

    flush();

    expect(element()).toHaveAttribute("data-type", "default");
  });

  it("挂载后下一帧才从 closed 进入 open（进出场动画的起始态）", () => {
    const callbacks: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      callbacks.push(cb);
      return 1;
    });

    const { element } = renderToast();
    flush();
    expect(element()).toHaveAttribute("data-state", "closed");

    for (const callback of callbacks) callback(0);
    flush();
    expect(element()).toHaveAttribute("data-state", "open");
  });

  it("richColors 默认为 false，toast 级设置优先于 Toaster 默认值", () => {
    flush();
    expect(renderToast().element()).toHaveAttribute(
      "data-rich-colors",
      "false",
    );
    flush();
    expect(renderToast({ defaultRichColors: true }).element()).toHaveAttribute(
      "data-rich-colors",
      "true",
    );
    flush();
    expect(
      renderToast({ defaultRichColors: true }, { richColors: false }).element(),
    ).toHaveAttribute("data-rich-colors", "false");
  });

  it("透传 testId 到 data-testid", () => {
    const { element } = renderToast({}, { testId: "save-toast" });

    flush();

    expect(element()).toHaveAttribute("data-testid", "save-toast");
  });

  it("class 与 classes 合并进 li 的 class", () => {
    // 注意：clsx 内部用 tailwind-merge，形如 from-* 的名字会被判为冲突而只留最后一个
    const { element } = renderToast(
      { class: "toaster-custom" },
      { class: "toast-custom", classes: { toast: "classes-custom" } },
    );

    flush();

    expect(element()).toHaveClass("toaster-custom");
    flush();
    expect(element()).toHaveClass("toast-custom");
    flush();
    expect(element()).toHaveClass("classes-custom");
  });

  it("表面配方与浮层一致：popover 背景 + ring 描边，不用实色 border", () => {
    const element = renderToast({}, { type: "success" }).element();

    flush();

    expect(element).toHaveClass("bg-popover");
    flush();
    expect(element).toHaveClass("ring-1");
    flush();
    expect(element).toHaveClass("ring-foreground/10");
    flush();
    expect(element).not.toHaveClass("border");
  });

  it("默认不用 richColors 时状态只体现在图标颜色上", () => {
    const element = renderToast({}, { type: "success" }).element();

    flush();

    expect(element).not.toHaveClass("bg-success/10");
    flush();
    expect(element).not.toHaveClass("text-success");
  });

  it("richColors 命中状态时铺不透明底色并让标题跟随语义色", () => {
    const element = renderToast(
      {},
      { type: "error", richColors: true },
    ).element();

    // 必须是 color-mix 到 --popover 的不透明底色：直接叠 /10 透明色会让
    // 堆叠的多条 toast 互相透出（见 DESIGN.md 4.1）。
    // 另外必须用 oklab：oklch 是极坐标，消色 --popover 的 hue=0 会把蓝色/绿色
    // 的 hue 一起拉向 0，混出来全是红色。
    flush();
    expect(element.className).toContain("color-mix");
    flush();
    expect(element.className).toContain("in_oklab");
    flush();
    expect(element.className).not.toContain("in_oklch");
    flush();
    expect(element.className).toContain("var(--destructive)_10%");
    flush();
    expect(element).toHaveClass("text-destructive");
    // 描边不随状态变色：仍是中性灰，彩色边框由使用方覆盖
    flush();
    expect(element).toHaveClass("ring-foreground/10");
    flush();
    expect(element.className).not.toContain("ring-destructive");
  });

  it("默认 variant 是 popover：popover 表面 + 语义色图标 + popover-foreground 文字", () => {
    const element = renderToast({}, { type: "success" }).element();
    const icon = element.querySelector('[data-slot="toast-icon"]');

    flush();

    expect(element).toHaveAttribute("data-variant", "popover");
    flush();
    expect(element).toHaveClass("bg-popover");
    flush();
    expect(element).toHaveClass("text-popover-foreground");
    flush();
    expect(element.className).not.toContain("color-mix");
    flush();
    expect(icon).toHaveClass("text-success");
  });

  it("variant 默认值可被 Toaster 级 variant 覆盖", () => {
    const element = renderToast(
      { variant: "semantic" },
      { type: "success" },
    ).element();

    flush();

    expect(element).toHaveAttribute("data-variant", "semantic");
    flush();
    expect(element.className).toContain("color-mix");
  });

  it("单条 toast 的 variant 优先于 Toaster 级 variant", () => {
    const element = renderToast(
      { variant: "colored" },
      { type: "warning", variant: "popover" },
    ).element();

    flush();

    expect(element).toHaveAttribute("data-variant", "popover");
    flush();
    expect(element).toHaveClass("bg-popover");
  });

  it("variant=colored 使用实色状态底与 foreground 文字", () => {
    const element = renderToast(
      { variant: "colored" },
      { type: "error" },
    ).element();

    flush();

    expect(element).toHaveAttribute("data-variant", "colored");
    flush();
    expect(element).toHaveClass("bg-destructive");
    flush();
    expect(element).toHaveClass("text-destructive-foreground");
    flush();
    expect(element.className).toContain(
      "[&_[data-slot=toast-icon]]:text-destructive-foreground",
    );
  });

  it("variant=colored 的 default / loading 使用 primary 实底", () => {
    for (const type of ["default", "loading"] as const) {
      const element = renderToast({ variant: "colored" }, { type }).element();

      flush();

      expect(element).toHaveClass("bg-primary");
      flush();
      expect(element).toHaveClass("text-primary-foreground");
    }
  });

  it("richColors=true 等价于 variant=semantic", () => {
    const element = renderToast(
      {},
      { type: "info", richColors: true },
    ).element();

    flush();

    expect(element).toHaveAttribute("data-variant", "semantic");
    flush();
    expect(element.className).toContain("color-mix");
  });

  it("richColors 不改变描边颜色，彩色边框留给使用方覆盖", () => {
    const types = ["success", "info", "warning", "error"] as const;

    for (const type of types) {
      const element = renderToast({}, { type, richColors: true }).element();

      flush();

      expect(element).toHaveClass("ring-foreground/10");
      flush();
      expect(element.className).not.toMatch(
        /ring-(success|info|warning|destructive)/,
      );
    }
  });

  it("richColors 的底色不是半透明背景，避免堆叠时互相透出", () => {
    const types = ["success", "info", "warning", "error"] as const;

    for (const type of types) {
      const element = renderToast({}, { type, richColors: true }).element();

      flush();

      expect(element.className).not.toMatch(
        /bg-(success|info|warning|destructive)\/10/,
      );
      flush();
      expect(element.className).toContain("var(--popover)");
    }
  });

  it("richColors 对没有专属配色的 default 保持中性表面", () => {
    const element = renderToast({}, { richColors: true }).element();

    flush();

    expect(element).toHaveClass("bg-popover");
    flush();
    expect(element).not.toHaveClass("text-success");
    flush();
    expect(element).not.toHaveClass("text-destructive");
  });

  it("closeButton 开启时给标题区留出右侧内边距", () => {
    flush();
    expect(renderToast({ closeButton: true }).element()).toHaveClass("pr-8");
    flush();
    expect(renderToast({ closeButton: false }).element()).not.toHaveClass(
      "pr-8",
    );
  });
});

describe("Toast 内容", () => {
  it("渲染 title 与 description", () => {
    const { container } = renderToast({}, { description: "草稿已同步" });

    flush();

    expect(
      container.querySelector('[data-slot="toast-title"]'),
    ).toHaveTextContent("已保存");
    flush();
    expect(
      container.querySelector('[data-slot="toast-description"]'),
    ).toHaveTextContent("草稿已同步");
  });

  it("title / description 支持惰性函数", () => {
    const { container } = renderToast(
      {},
      { title: () => "函数标题", description: () => "函数描述" },
    );

    flush();

    expect(
      container.querySelector('[data-slot="toast-title"]'),
    ).toHaveTextContent("函数标题");
    flush();
    expect(
      container.querySelector('[data-slot="toast-description"]'),
    ).toHaveTextContent("函数描述");
  });

  it("没有 description 时不渲染描述节点", () => {
    const { container } = renderToast();

    flush();

    expect(
      container.querySelector('[data-slot="toast-description"]'),
    ).toBeNull();
  });

  it("提供 jsx 时走自定义渲染，不渲染标题/图标结构", () => {
    const { container } = renderToast({}, { jsx: <p>完全自定义</p> });

    flush();

    expect(container.querySelector("p")).toHaveTextContent("完全自定义");
    flush();
    expect(container.querySelector('[data-slot="toast-content"]')).toBeNull();
    flush();
    expect(container.querySelector('[data-slot="toast-icon"]')).toBeNull();
  });
});

describe("Toast 图标", () => {
  it.each(["success", "info", "warning", "error"] as const)(
    "%s 类型渲染内置图标",
    (type) => {
      const { container } = renderToast({}, { type });

      const icon = container.querySelector('[data-slot="toast-icon"]');
      flush();
      expect(icon).not.toBeNull();
      flush();
      expect(icon?.querySelector("svg")).not.toBeNull();
    },
  );

  it("loading 类型的内置图标是旋转的 loader", () => {
    const { container } = renderToast({}, { type: "loading" });

    const svg = container.querySelector('[data-slot="toast-icon"] svg');
    flush();
    expect(svg).toHaveClass("animate-spin");
  });

  it("default 类型没有内置图标", () => {
    const { container } = renderToast();

    flush();

    expect(container.querySelector('[data-slot="toast-icon"]')).toBeNull();
  });

  it("icons 映射覆盖内置图标", () => {
    const { container } = renderToast(
      { icons: { success: <span data-icon="mapped" /> } },
      { type: "success" },
    );

    flush();

    expect(container.querySelector('[data-icon="mapped"]')).not.toBeNull();
    flush();
    expect(container.querySelector('[data-slot="toast-icon"] svg')).toBeNull();
  });

  it("icons 未提供对应类型时回退到内置图标", () => {
    const { container } = renderToast(
      { icons: { error: <span data-icon="error" /> } },
      { type: "success" },
    );

    flush();

    expect(
      container.querySelector('[data-slot="toast-icon"] svg'),
    ).not.toBeNull();
  });

  it("toast.icon 优先于 icons 映射与内置图标", () => {
    const { container } = renderToast(
      { icons: { success: <span data-icon="mapped" /> } },
      { type: "success", icon: <span data-icon="explicit" /> },
    );

    flush();

    expect(
      container.querySelector('[data-icon="explicit"]'),
    ).toBeInTheDocument();
    flush();
    expect(container.querySelector('[data-icon="mapped"]')).toBeNull();
  });
});

describe("Toast 操作按钮", () => {
  it("Action 形式的 action 渲染按钮并展示 label", () => {
    const { container } = renderToast(
      {},
      { action: { label: "撤销", onClick: vi.fn() } },
    );

    flush();

    expect(
      container.querySelector('[data-slot="toast-action"]'),
    ).toHaveTextContent("撤销");
  });

  it("点击 action 先回调 onClick 再关闭", () => {
    const onClick = vi.fn();
    const onDismiss = vi.fn();
    const { container, element, onRemove } = renderToast(
      {},
      { action: { label: "撤销", onClick }, onDismiss },
    );

    fireEvent.click(
      container.querySelector('[data-slot="toast-action"]') as HTMLElement,
    );

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(element()).toHaveAttribute("data-state", "closed");
    flush();
    expect(onDismiss).toHaveBeenCalledWith(
      expect.objectContaining({ id: "t1" }),
    );

    vi.advanceTimersByTime(199);
    flush();
    expect(onRemove).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    flush();
    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("action 的 onClick 调用 preventDefault 时保持打开", () => {
    const { container, element } = renderToast(
      {},
      {
        action: {
          label: "撤销",
          onClick: (event) => event.preventDefault(),
        },
      },
    );

    fireEvent.click(
      container.querySelector('[data-slot="toast-action"]') as HTMLElement,
    );

    flush();

    expect(element()).toHaveAttribute("data-state", "open");
  });

  it("非 Action 的 action 作为自定义元素直接渲染", () => {
    const { container } = renderToast({}, { action: <a href="/undo">撤销</a> });

    flush();

    expect(container.querySelector("a")).toHaveAttribute("href", "/undo");
    flush();
    expect(container.querySelector('[data-slot="toast-action"]')).toBeNull();
  });

  it("cancel 与 action 走同一套关闭语义", () => {
    const onClick = vi.fn();
    const { container, element } = renderToast(
      {},
      { cancel: { label: "不再提示", onClick } },
    );

    fireEvent.click(
      container.querySelector('[data-slot="toast-cancel"]') as HTMLElement,
    );

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(element()).toHaveAttribute("data-state", "closed");
  });

  it("非 Action 的 cancel 作为自定义元素直接渲染", () => {
    const { container } = renderToast({}, { cancel: <em>取消</em> });

    flush();

    expect(container.querySelector("em")).toHaveTextContent("取消");
    flush();
    expect(container.querySelector('[data-slot="toast-cancel"]')).toBeNull();
  });
});

describe("Toast 关闭按钮", () => {
  it("closeButton 开启时渲染关闭按钮，默认无障碍名为 Close toast", () => {
    const { container } = renderToast({ closeButton: true });

    flush();

    expect(
      container.querySelector('[data-slot="toast-close"]'),
    ).toHaveAccessibleName("Close toast");
  });

  it("支持自定义关闭按钮无障碍名", () => {
    const { container } = renderToast({
      closeButton: true,
      closeButtonAriaLabel: "关闭通知",
    });

    flush();

    expect(
      container.querySelector('[data-slot="toast-close"]'),
    ).toHaveAccessibleName("关闭通知");
  });

  it("点击关闭按钮触发退场并在动画结束后移除", () => {
    const onDismiss = vi.fn();
    const { container, element, onRemove } = renderToast(
      { closeButton: true },
      { onDismiss },
    );

    fireEvent.click(
      container.querySelector('[data-slot="toast-close"]') as HTMLElement,
    );

    flush();

    expect(element()).toHaveAttribute("data-state", "closed");
    flush();
    expect(onDismiss).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(200);
    flush();
    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("重复点击关闭按钮只触发一次 onDismiss", () => {
    const onDismiss = vi.fn();
    const { container } = renderToast({ closeButton: true }, { onDismiss });

    const button = container.querySelector(
      '[data-slot="toast-close"]',
    ) as HTMLElement;
    fireEvent.click(button);
    flush();
    fireEvent.click(button);

    flush();

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("dismissible=false 时不渲染关闭按钮", () => {
    const { container } = renderToast(
      { closeButton: true },
      { dismissible: false },
    );

    flush();

    expect(container.querySelector('[data-slot="toast-close"]')).toBeNull();
  });

  it("loading 类型是常驻的，不渲染关闭按钮", () => {
    const { container } = renderToast(
      { closeButton: true },
      { type: "loading" },
    );

    flush();

    expect(container.querySelector('[data-slot="toast-close"]')).toBeNull();
  });

  it("closeButton 关闭时不渲染关闭按钮", () => {
    const { container } = renderToast({ closeButton: false });

    flush();

    expect(container.querySelector('[data-slot="toast-close"]')).toBeNull();
  });
});

describe("Toast 自动关闭", () => {
  it("默认 4000ms 后回调 onAutoClose 并退场", () => {
    const onAutoClose = vi.fn();
    const { element, onRemove } = renderToast({}, { onAutoClose });

    vi.advanceTimersByTime(3999);
    flush();
    expect(element()).toHaveAttribute("data-state", "open");

    vi.advanceTimersByTime(1);
    flush();
    expect(onAutoClose).toHaveBeenCalledWith(
      expect.objectContaining({ id: "t1" }),
    );
    flush();
    expect(element()).toHaveAttribute("data-state", "closed");

    vi.advanceTimersByTime(200);
    flush();
    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("toast 级 duration 优先于 Toaster 的 duration", () => {
    const { element } = renderToast({ duration: 5000 }, { duration: 1000 });

    vi.advanceTimersByTime(1000);
    flush();
    expect(element()).toHaveAttribute("data-state", "closed");
  });

  it("没有 toast 级 duration 时使用 Toaster 的 duration", () => {
    const { element } = renderToast({ duration: 1000 });

    vi.advanceTimersByTime(999);
    flush();
    expect(element()).toHaveAttribute("data-state", "open");
    vi.advanceTimersByTime(1);
    flush();
    expect(element()).toHaveAttribute("data-state", "closed");
  });

  it.each([
    ["duration 为 Infinity", { duration: Infinity }],
    ["duration 为 0", { duration: 0 }],
    ["loading 类型", { type: "loading" as const }],
  ])("%s 时不安排自动关闭", (_name, toast) => {
    const onAutoClose = vi.fn();
    const { element } = renderToast({}, { ...toast, onAutoClose });

    vi.advanceTimersByTime(10_000);

    flush();

    expect(onAutoClose).not.toHaveBeenCalled();
    flush();
    expect(element()).toHaveAttribute("data-state", "open");
  });
});

describe("Toast 外部 dismiss", () => {
  it("toast.delete 置位后退场并通知 onDismiss", () => {
    const onDismiss = vi.fn();
    const { element, onRemove } = renderToast({}, { delete: true, onDismiss });

    flush();

    expect(onDismiss).toHaveBeenCalledTimes(1);
    flush();
    expect(element()).toHaveAttribute("data-state", "closed");

    vi.advanceTimersByTime(200);
    flush();
    expect(onRemove).toHaveBeenCalledWith("t1");
  });
});

/** 触发一次完整的滑动手势（window 上监听 move/up） */
function swipe(
  element: HTMLElement,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const down = new MouseEvent("pointerdown", {
    bubbles: true,
    button: 0,
    clientX: from.x,
    clientY: from.y,
  });
  Object.defineProperty(down, "pointerId", { value: 1 });
  element.dispatchEvent(down);

  const move = new MouseEvent("pointermove", {
    bubbles: true,
    clientX: to.x,
    clientY: to.y,
  });
  Object.defineProperty(move, "pointerId", { value: 1 });
  window.dispatchEvent(move);

  const up = new MouseEvent("pointerup", {
    bubbles: true,
    clientX: to.x,
    clientY: to.y,
  });
  Object.defineProperty(up, "pointerId", { value: 1 });
  window.dispatchEvent(up);
}

describe("Toast 滑动关闭", () => {
  it("沿允许方向越过阈值后关闭并在退场动画后移除", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["right"] },
      {},
    );
    flush();

    swipe(element(), { x: 0, y: 0 }, { x: 80, y: 0 });
    flush();

    vi.advanceTimersByTime(200);
    flush();

    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("方向不在白名单内时不关闭", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["bottom"] },
      {},
    );
    flush();

    swipe(element(), { x: 0, y: 0 }, { x: 80, y: 0 });
    flush();

    vi.advanceTimersByTime(200);
    flush();

    expect(onRemove).not.toHaveBeenCalled();
  });

  it("位移低于阈值时回弹、不关闭", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["right"] },
      {},
    );
    flush();

    swipe(element(), { x: 0, y: 0 }, { x: 30, y: 0 });
    flush();

    vi.advanceTimersByTime(200);

    expect(onRemove).not.toHaveBeenCalled();
    expect(element().hasAttribute("data-swiping")).toBe(false);
  });

  it("拖动过程中写 data-swiping 并位移，松手后复位", () => {
    const { element } = renderToast({ swipeDirections: ["right"] }, {});
    flush();

    const down = new MouseEvent("pointerdown", {
      bubbles: true,
      button: 0,
      clientX: 0,
      clientY: 0,
    });
    Object.defineProperty(down, "pointerId", { value: 2 });
    element().dispatchEvent(down);

    const move = new MouseEvent("pointermove", {
      bubbles: true,
      clientX: 40,
      clientY: 0,
    });
    Object.defineProperty(move, "pointerId", { value: 2 });
    window.dispatchEvent(move);
    flush();

    expect(element().hasAttribute("data-swiping")).toBe(true);
    expect(element().style.transform).toContain("40px");

    // 已进入拖动态后继续移动：直接跟手（不再走起拖分支）
    const moveAgain = new MouseEvent("pointermove", {
      bubbles: true,
      clientX: 55,
      clientY: 0,
    });
    Object.defineProperty(moveAgain, "pointerId", { value: 2 });
    window.dispatchEvent(moveAgain);
    flush();

    expect(element().style.transform).toContain("55px");

    const up = new MouseEvent("pointerup", {
      bubbles: true,
      clientX: 40,
      clientY: 0,
    });
    Object.defineProperty(up, "pointerId", { value: 2 });
    window.dispatchEvent(up);
    flush();

    expect(element().hasAttribute("data-swiping")).toBe(false);
  });

  it("dismissible=false 时忽略滑动手势", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["right"] },
      { dismissible: false },
    );
    flush();

    swipe(element(), { x: 0, y: 0 }, { x: 120, y: 0 });
    flush();
    vi.advanceTimersByTime(200);
    flush();

    expect(onRemove).not.toHaveBeenCalled();
  });

  it("loading toast 不参与滑动关闭", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["right"] },
      { type: "loading" },
    );
    flush();

    swipe(element(), { x: 0, y: 0 }, { x: 120, y: 0 });
    flush();
    vi.advanceTimersByTime(200);
    flush();

    expect(onRemove).not.toHaveBeenCalled();
  });

  it("pointercancel 取消拖动且不关闭", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["right"] },
      {},
    );
    flush();

    const down = new MouseEvent("pointerdown", {
      bubbles: true,
      button: 0,
      clientX: 0,
      clientY: 0,
    });
    Object.defineProperty(down, "pointerId", { value: 3 });
    element().dispatchEvent(down);

    const move = new MouseEvent("pointermove", {
      bubbles: true,
      clientX: 80,
      clientY: 0,
    });
    Object.defineProperty(move, "pointerId", { value: 3 });
    window.dispatchEvent(move);
    flush();

    const cancel = new MouseEvent("pointercancel");
    Object.defineProperty(cancel, "pointerId", { value: 3 });
    window.dispatchEvent(cancel);
    flush();
    vi.advanceTimersByTime(200);

    expect(onRemove).not.toHaveBeenCalled();
    expect(element().hasAttribute("data-swiping")).toBe(false);
  });
});

describe("Toast 反色与 Toaster 级配置", () => {
  it("invert 输出 data-invert 与反色类名", () => {
    const { element } = renderToast({ invert: true }, {});
    flush();

    expect(element()).toHaveAttribute("data-invert");
    expect(element()).toHaveClass("bg-foreground", "text-background");
  });

  it("toast.classes 覆盖 Toaster 级 classes", () => {
    const { element } = renderToast(
      { classes: { toast: "from-toaster" } },
      { classes: { toast: "from-toast" } },
    );
    flush();

    expect(element()).toHaveClass("from-toast");
    expect(element()).not.toHaveClass("from-toaster");
  });

  it("动画时长与 useToastLifecycle 的移除兜底一致", () => {
    const { element } = renderToast({}, {});
    flush();

    expect(element().style.animationDuration).toBe("200ms");
  });

  it("调用方 style 可以覆盖动画时长", () => {
    const { element } = renderToast(
      { style: { "animation-duration": "50ms" } },
      {},
    );
    flush();

    expect(element().style.animationDuration).toBe("50ms");
  });

  it("Toaster 级 style 与单条 style 合并，单条优先", () => {
    const { element } = renderToast(
      { style: { width: "200px", color: "red" } },
      { style: { color: "blue" } },
    );
    flush();

    expect(element().style.width).toBe("200px");
    expect(element().style.color).toBe("blue");
  });
});

describe("Toast 滑动手势边界", () => {
  function pointer(
    type: string,
    init: { pointerId?: number; clientX?: number; clientY?: number },
  ) {
    const event = new MouseEvent(type, {
      bubbles: true,
      button: 0,
      clientX: init.clientX ?? 0,
      clientY: init.clientY ?? 0,
    });
    Object.defineProperty(event, "pointerId", { value: init.pointerId ?? 1 });
    return event;
  }

  it("未配置 swipeDirections 时默认不允许滑动", () => {
    const { element, onRemove } = renderToast({}, {});
    flush();

    const down = new MouseEvent("pointerdown", {
      bubbles: true,
      button: 0,
      clientX: 0,
      clientY: 0,
    });
    Object.defineProperty(down, "pointerId", { value: 20 });
    element().dispatchEvent(down);

    const move = new MouseEvent("pointermove", {
      bubbles: true,
      clientX: 120,
      clientY: 0,
    });
    Object.defineProperty(move, "pointerId", { value: 20 });
    window.dispatchEvent(move);

    const up = new MouseEvent("pointerup", {
      bubbles: true,
      clientX: 120,
      clientY: 0,
    });
    Object.defineProperty(up, "pointerId", { value: 20 });
    window.dispatchEvent(up);
    flush();
    vi.advanceTimersByTime(200);

    expect(onRemove).not.toHaveBeenCalled();
    expect(element().hasAttribute("data-swiping")).toBe(false);
  });

  it("没有按下时不响应 window 上的 move/up", () => {
    renderToast({ swipeDirections: ["right"] }, {});

    expect(() => {
      window.dispatchEvent(pointer("pointermove", { clientX: 80 }));
      window.dispatchEvent(pointer("pointerup", { clientX: 80 }));
    }).not.toThrow();
  });

  it("按下后未移动就松手不关闭", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["right"] },
      {},
    );
    flush();

    element().dispatchEvent(pointer("pointerdown", { pointerId: 4 }));
    window.dispatchEvent(pointer("pointerup", { pointerId: 4 }));
    flush();
    vi.advanceTimersByTime(200);

    expect(onRemove).not.toHaveBeenCalled();
  });

  it("未越过起拖阈值时不进入拖动态", () => {
    const { element } = renderToast({ swipeDirections: ["right"] }, {});
    flush();

    element().dispatchEvent(pointer("pointerdown", { pointerId: 5 }));
    window.dispatchEvent(pointer("pointermove", { pointerId: 5, clientX: 4 }));
    flush();

    expect(element().hasAttribute("data-swiping")).toBe(false);
    window.dispatchEvent(pointer("pointerup", { pointerId: 5, clientX: 4 }));
  });

  it("pointerId 不匹配的 move/up 被忽略", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["right"] },
      {},
    );
    flush();

    element().dispatchEvent(pointer("pointerdown", { pointerId: 6 }));
    window.dispatchEvent(pointer("pointermove", { pointerId: 7, clientX: 80 }));
    window.dispatchEvent(pointer("pointerup", { pointerId: 7, clientX: 80 }));
    flush();
    vi.advanceTimersByTime(200);

    expect(element().hasAttribute("data-swiping")).toBe(false);
    expect(onRemove).not.toHaveBeenCalled();
    window.dispatchEvent(pointer("pointerup", { pointerId: 6 }));
  });

  it("向下滑动在允许方向内时关闭", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["bottom"] },
      {},
    );
    flush();

    element().dispatchEvent(pointer("pointerdown", { pointerId: 8 }));
    window.dispatchEvent(pointer("pointermove", { pointerId: 8, clientY: 70 }));
    window.dispatchEvent(pointer("pointerup", { pointerId: 8, clientY: 70 }));
    flush();
    vi.advanceTimersByTime(200);
    flush();

    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("向左滑动：纵向位移更大时按纵向方向判定", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["left"] },
      {},
    );
    flush();

    // dx=-30, dy=60 → 主方向是 bottom，不在白名单 → 手势作废
    element().dispatchEvent(pointer("pointerdown", { pointerId: 9 }));
    window.dispatchEvent(
      pointer("pointermove", { pointerId: 9, clientX: -30, clientY: 60 }),
    );
    window.dispatchEvent(
      pointer("pointerup", { pointerId: 9, clientX: -30, clientY: 60 }),
    );
    flush();
    vi.advanceTimersByTime(200);

    expect(onRemove).not.toHaveBeenCalled();
  });

  it("向上滑动（top）在允许方向内时关闭", () => {
    const { element, onRemove } = renderToast({ swipeDirections: ["top"] }, {});
    flush();

    element().dispatchEvent(pointer("pointerdown", { pointerId: 10 }));
    window.dispatchEvent(
      pointer("pointermove", { pointerId: 10, clientY: -70 }),
    );
    window.dispatchEvent(pointer("pointerup", { pointerId: 10, clientY: -70 }));
    flush();
    vi.advanceTimersByTime(200);
    flush();

    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("向左滑动（left）在允许方向内时关闭", () => {
    const { element, onRemove } = renderToast(
      { swipeDirections: ["left"] },
      {},
    );
    flush();

    element().dispatchEvent(pointer("pointerdown", { pointerId: 11 }));
    window.dispatchEvent(
      pointer("pointermove", { pointerId: 11, clientX: -70 }),
    );
    window.dispatchEvent(pointer("pointerup", { pointerId: 11, clientX: -70 }));
    flush();
    vi.advanceTimersByTime(200);
    flush();

    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("非主按钮按下不开始手势", () => {
    const { element } = renderToast({ swipeDirections: ["right"] }, {});
    flush();

    const event = new MouseEvent("pointerdown", {
      bubbles: true,
      button: 2,
      clientX: 0,
      clientY: 0,
    });
    Object.defineProperty(event, "pointerId", { value: 12 });
    element().dispatchEvent(event);
    window.dispatchEvent(
      pointer("pointermove", { pointerId: 12, clientX: 80 }),
    );
    flush();

    expect(element().hasAttribute("data-swiping")).toBe(false);
    window.dispatchEvent(pointer("pointerup", { pointerId: 12, clientX: 80 }));
  });
});

describe("Toast - 退场动画", () => {
  it("关闭后 animationend 立即移除，子元素动画不会提前移除", () => {
    const onDismiss = vi.fn();
    const { container, element, onRemove } = renderToast(
      { closeButton: true },
      { onDismiss },
    );
    const closeButton = container.querySelector(
      '[data-slot="toast-close"]',
    ) as HTMLElement;

    fireEvent.click(closeButton);
    flush();
    expect(element()).toHaveAttribute("data-state", "closed");

    // 子元素冒泡的 animationend 不影响整条 toast。
    fireEvent.animationEnd(closeButton);
    flush();
    expect(onRemove).not.toHaveBeenCalled();

    fireEvent.animationEnd(element());
    flush();
    expect(onRemove).toHaveBeenCalledWith("t1");
  });
});

describe("Toast - 动画事件边界", () => {
  it("打开状态收到 animationend 不会移除", () => {
    const { element, onRemove } = renderToast();
    flush();

    fireEvent.animationEnd(element());
    flush();

    expect(element()).toHaveAttribute("data-state", "open");
    expect(onRemove).not.toHaveBeenCalled();
  });
});
