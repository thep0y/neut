import { fireEvent, render } from "@solidjs/testing-library";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HoverCard } from "~/components/hover-card/HoverCard/HoverCard";
import { HoverCardContent } from "~/components/hover-card/HoverCardContent/HoverCardContent";
import { HoverCardTrigger } from "~/components/hover-card/HoverCardTrigger/HoverCardTrigger";
import type { HoverCardChangeEventDetails } from "~/components/hover-card/hover-card.types";
import { createSignal, flush } from "solid-js";

/**
 * HoverCard 的开关时序测试。
 *
 * 与 Tooltip 的关键差异：
 * - 默认延时更长（open 700ms / close 300ms），因为 hover-card 是"主动探索"型信息；
 * - 延时可由根组件或 trigger 覆盖，**trigger 优先**；
 * - focus 同样跳过延时（键盘可达），mousedown 后的自动 focus 被忽略；
 * - hover-card **没有** TooltipGroup 式的组内抢占。
 */
function renderCard(
  props: {
    defaultOpen?: boolean;
    open?: boolean;
    onOpenChange?: (
      open: boolean,
      details: HoverCardChangeEventDetails,
    ) => void;
    disabled?: boolean;
    delay?: number;
    closeDelay?: number;
    triggerProps?: Record<string, unknown>;
    contentProps?: Record<string, unknown>;
  } = {},
) {
  return render(() => (
    <HoverCard
      defaultOpen={props.defaultOpen}
      open={props.open}
      onOpenChange={props.onOpenChange}
      disabled={props.disabled}
      delay={props.delay}
      closeDelay={props.closeDelay}
    >
      <HoverCardTrigger {...props.triggerProps}>悬停我</HoverCardTrigger>
      <HoverCardContent {...props.contentProps}>卡片内容</HoverCardContent>
    </HoverCard>
  ));
}

function trigger(): HTMLElement {
  return document.querySelector(
    '[data-slot="hover-card-trigger"]',
  ) as HTMLElement;
}

function content(): HTMLElement | null {
  return document.querySelector('[role="dialog"]');
}

/**
 * jsdom 没有布局引擎：`getBoundingClientRect()` 恒为 0、`documentElement.clientWidth`
 * 恒为 0。HoverCardContent 的可见性由 `hide()` 中间件决定——参照矩形完全落在
 * 视口边界外（0 宽的边界把任何矩形都判成"在边界外"）时 `referenceHidden` 为 true，
 * 组件会走退场兜底把浮层卸载，"下一帧切 data-state=open"这条真实分支因此走不到。
 * 按 TESTING.md §8「布局相关」的做法显式 stub 这两个布局量（只 stub 系统边界）。
 */
function stubViewport(width = 1024, height = 768) {
  Object.defineProperty(document.documentElement, "clientWidth", {
    configurable: true,
    value: width,
  });
  Object.defineProperty(document.documentElement, "clientHeight", {
    configurable: true,
    value: height,
  });
}

function restoreViewport() {
  delete (document.documentElement as unknown as Record<string, unknown>)
    .clientWidth;
  delete (document.documentElement as unknown as Record<string, unknown>)
    .clientHeight;
}

/** 让参照元素报告一个视口内的矩形（message-scroller 的 stubRect 宽度为 0，会仍被判隐藏） */
function stubTriggerRect(el: Element) {
  el.getBoundingClientRect = () =>
    ({
      top: 100,
      bottom: 120,
      left: 100,
      right: 150,
      width: 50,
      height: 20,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    }) as DOMRect;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  restoreViewport();
  vi.restoreAllMocks();
});

describe("HoverCard - 初始状态与 ARIA", () => {
  it("默认关闭：不渲染内容", () => {
    renderCard();

    flush();

    expect(content()).toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("关闭时保留调用方 aria-describedby", () => {
    renderCard({ triggerProps: { "aria-describedby": "external-help" } });

    flush();

    expect(trigger()).toHaveAttribute("aria-describedby", "external-help");
  });

  it("调用方 aria-describedby 与 content id 合并", () => {
    renderCard({
      defaultOpen: true,
      triggerProps: { "aria-describedby": "external-help" },
    });

    flush();

    expect(trigger()).toHaveAttribute(
      "aria-describedby",
      `external-help ${content()!.id}`,
    );
  });

  it("关闭时 trigger 没有 aria-describedby", () => {
    renderCard();

    flush();

    expect(trigger()).not.toHaveAttribute("aria-describedby");
  });

  it("保留用户 onFocusIn 并保持内容打开", () => {
    const onFocusIn = vi.fn();
    renderCard({ defaultOpen: true, contentProps: { onFocusIn } });

    flush();
    fireEvent.focusIn(content()!);
    flush();

    expect(onFocusIn).toHaveBeenCalledTimes(1);
    expect(content()).toBeInTheDocument();
  });

  it("defaultOpen 时初始打开并建立关联", () => {
    renderCard({ defaultOpen: true });

    flush();

    expect(content()).toBeInTheDocument();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
    flush();
    expect(trigger()).toHaveAttribute("data-popup-open", "");
    flush();
    expect(trigger()).toHaveAttribute("aria-describedby", content()!.id);
  });

  it("父级用 signal 传 defaultOpen：初值生效，后续改 default 不覆盖本地开关状态", () => {
    const [defaultOpen, setDefaultOpen] = createSignal(true);
    render(() => (
      <HoverCard defaultOpen={defaultOpen()}>
        <HoverCardTrigger>悬停我</HoverCardTrigger>
        <HoverCardContent>卡片内容</HoverCardContent>
      </HoverCard>
    ));
    flush();
    expect(content()).toBeInTheDocument();
    expect(trigger()).toHaveAttribute("data-state", "open");

    setDefaultOpen(false);
    flush();

    expect(content()).toBeInTheDocument();
    expect(trigger()).toHaveAttribute("data-state", "open");
  });

  it("默认渲染 <a> 标签", () => {
    renderCard();

    flush();

    expect(trigger().tagName).toBe("A");
  });

  it("可以用 component 换成其它标签", () => {
    render(() => (
      <HoverCard>
        <HoverCardTrigger component="span">悬停我</HoverCardTrigger>
        <HoverCardContent>内容</HoverCardContent>
      </HoverCard>
    ));

    flush();

    expect(trigger().tagName).toBe("SPAN");
  });
});

describe("HoverCard - 延时开关", () => {
  it("默认 700ms 后才打开", async () => {
    renderCard();

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(500);
    flush();
    expect(content()).toBeNull();

    await vi.advanceTimersByTimeAsync(250);
    flush();
    expect(content()).toBeInTheDocument();
  });

  it("根组件的 delay 覆盖默认值", async () => {
    renderCard({ delay: 100 });

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(150);

    flush();

    expect(content()).toBeInTheDocument();
  });

  it("trigger 的 delay 优先于根组件", async () => {
    renderCard({ delay: 1000, triggerProps: { delay: 50 } });

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(100);

    flush();

    expect(content()).toBeInTheDocument();
  });

  it("延时内离开会取消打开", async () => {
    renderCard({ delay: 500 });

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(200);
    fireEvent.pointerLeave(trigger());
    await vi.advanceTimersByTimeAsync(800);

    flush();

    expect(content()).toBeNull();
  });

  it("离开后按默认 300ms 关闭", async () => {
    renderCard({ defaultOpen: true });

    fireEvent.pointerLeave(trigger());
    await vi.advanceTimersByTimeAsync(150);
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");

    await vi.advanceTimersByTimeAsync(200);
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("trigger 的 closeDelay 优先于根组件", async () => {
    renderCard({
      defaultOpen: true,
      closeDelay: 1000,
      triggerProps: { closeDelay: 50 },
    });

    fireEvent.pointerLeave(trigger());
    await vi.advanceTimersByTimeAsync(100);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("触摸 pointerenter 不打开（触摸没有 hover 语义）", async () => {
    renderCard({ delay: 0 });

    fireEvent.pointerEnter(trigger(), { pointerType: "touch" });
    await vi.advanceTimersByTimeAsync(1000);

    flush();

    expect(content()).toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("disabled 时 hover 不打开", async () => {
    renderCard({ disabled: true });

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(1000);

    flush();

    expect(content()).toBeNull();
  });

  it("trigger 自身 disabled 时也不打开", async () => {
    renderCard({ triggerProps: { disabled: true } });

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(1000);

    flush();

    expect(content()).toBeNull();
  });

  it("已打开时再次 pointerenter 不重复排程、不重复回调", async () => {
    const onOpenChange = vi.fn();
    renderCard({ defaultOpen: true, onOpenChange });

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(1000);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
  });
});

describe("HoverCard - 键盘与焦点（跳过延时）", () => {
  it("focus 立即打开，不等 delay", async () => {
    renderCard({ delay: 5000 });

    fireEvent.focus(trigger());
    await vi.advanceTimersByTimeAsync(0);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "open");
  });

  it("blur 立即关闭，不等 closeDelay", async () => {
    renderCard({ defaultOpen: true, closeDelay: 5000 });

    fireEvent.blur(trigger());
    await vi.advanceTimersByTimeAsync(0);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("Escape 立即关闭并阻止冒泡", async () => {
    renderCard({ defaultOpen: true, closeDelay: 5000 });
    const outer = vi.fn();
    document.addEventListener("keydown", outer);

    fireEvent.keyDown(trigger(), { key: "Escape" });
    await vi.advanceTimersByTimeAsync(0);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
    flush();
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener("keydown", outer);
  });

  it("未打开时 Escape 不做任何事", async () => {
    const onOpenChange = vi.fn();
    renderCard({ onOpenChange });

    fireEvent.keyDown(trigger(), { key: "Escape" });
    await vi.advanceTimersByTimeAsync(0);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("content 可聚焦、有默认可访问名", () => {
    renderCard({ defaultOpen: true });
    flush();

    expect(content()).toHaveAttribute("tabindex", "-1");
    expect(content()).toHaveAttribute("aria-label", "Hover card");
  });

  it("传 aria-labelledby 时不再输出默认 aria-label", () => {
    renderCard({
      defaultOpen: true,
      contentProps: { "aria-labelledby": "hover-title" },
    });
    flush();

    expect(content()).toHaveAttribute("aria-labelledby", "hover-title");
    expect(content()).not.toHaveAttribute("aria-label");
  });

  it("blur 到卡片内链接时保持打开", () => {
    render(() => (
      <HoverCard defaultOpen>
        <HoverCardTrigger>悬停我</HoverCardTrigger>
        <HoverCardContent>
          <a href="#detail">详情</a>
        </HoverCardContent>
      </HoverCard>
    ));
    flush();

    const link = content()!.querySelector("a")!;
    link.focus();
    fireEvent.blur(trigger(), { relatedTarget: link });
    flush();

    expect(content()).not.toBeNull();
  });

  it("disabled 时 focus 不打开", async () => {
    renderCard({ disabled: true });

    fireEvent.focus(trigger());
    await vi.advanceTimersByTimeAsync(0);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("mousedown 后的自动 focus 不会打开卡片", async () => {
    renderCard();

    fireEvent.mouseDown(trigger());
    fireEvent.focus(trigger());
    await vi.advanceTimersByTimeAsync(1000);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("mouseup 之后的键盘 focus 仍会打开", async () => {
    renderCard();

    fireEvent.mouseDown(trigger());
    fireEvent.mouseUp(document);
    fireEvent.focus(trigger());
    await vi.advanceTimersByTimeAsync(0);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "open");
  });

  it("mousedown 本身不关闭已打开的卡片（与 Tooltip 不同）", async () => {
    renderCard({ defaultOpen: true });

    fireEvent.mouseDown(trigger());
    await vi.advanceTimersByTimeAsync(0);

    // HoverCard 的 mousedown 只设标记，不主动关闭
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
  });
});

describe("HoverCard - 悬停打开后的关闭路径（回归）", () => {
  it("悬停打开后焦点在页面其他位置时 Escape 也能关闭", async () => {
    const onOpenChange = vi.fn();
    renderCard({ delay: 0, onOpenChange });

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(0);
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");

    fireEvent.keyDown(document.body, { key: "Escape" });
    await vi.advanceTimersByTimeAsync(0);
    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
  });

  it("焦点在卡片内容内时 Escape 同样关闭", () => {
    renderCard({ defaultOpen: true });
    flush();
    const link = document.createElement("a");
    link.href = "#detail";
    content()!.appendChild(link);
    link.focus();

    fireEvent.keyDown(link, { key: "Escape" });
    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("焦点离开卡片到页面外部时关闭，移到空目标也关闭", () => {
    renderCard({ defaultOpen: true });
    flush();
    const outside = document.createElement("button");
    document.body.appendChild(outside);

    fireEvent(
      content()!,
      new FocusEvent("focusout", {
        bubbles: true,
        cancelable: true,
        relatedTarget: outside,
      }),
    );
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");

    renderCard({ defaultOpen: true });
    flush();
    const surfaces = document.querySelectorAll('[role="dialog"]');
    const second = surfaces[surfaces.length - 1]!;
    fireEvent(
      second,
      new FocusEvent("focusout", {
        bubbles: true,
        cancelable: true,
        relatedTarget: null,
      }),
    );
    flush();
    expect(
      document.querySelectorAll('[data-slot="hover-card-trigger"]')[1],
    ).toHaveAttribute("data-state", "closed");
  });

  it("焦点仍在卡片内或移回 trigger 时保持打开", () => {
    renderCard({ defaultOpen: true });
    flush();
    const inner = document.createElement("button");
    content()!.appendChild(inner);

    fireEvent(
      content()!,
      new FocusEvent("focusout", {
        bubbles: true,
        cancelable: true,
        relatedTarget: inner,
      }),
    );
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");

    fireEvent(
      content()!,
      new FocusEvent("focusout", {
        bubbles: true,
        cancelable: true,
        relatedTarget: trigger(),
      }),
    );
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
  });

  it("用户 onFocusOut 调用 preventDefault 时跳过关闭", () => {
    const onFocusOut = vi.fn((event: FocusEvent) => event.preventDefault());
    renderCard({ defaultOpen: true, contentProps: { onFocusOut } });
    flush();
    const outside = document.createElement("button");
    document.body.appendChild(outside);

    fireEvent(
      content()!,
      new FocusEvent("focusout", {
        bubbles: true,
        cancelable: true,
        relatedTarget: outside,
      }),
    );
    flush();

    expect(onFocusOut).toHaveBeenCalledTimes(1);
    expect(trigger()).toHaveAttribute("data-state", "open");
  });
});

describe("HoverCard - 内容可交互（keepOpen）", () => {
  it("鼠标移入内容会取消待关闭计时", async () => {
    stubViewport();
    render(() => (
      <HoverCard defaultOpen>
        <HoverCardTrigger ref={stubTriggerRect}>悬停我</HoverCardTrigger>
        <HoverCardContent>卡片内容</HoverCardContent>
      </HoverCard>
    ));
    const surface = content()!;

    // 移出 trigger：按默认 300ms 排入关闭计时
    fireEvent.pointerLeave(trigger());
    await vi.advanceTimersByTimeAsync(100);
    // 还没到 300ms，此时移入内容 → keepOpen 取消关闭
    fireEvent.mouseEnter(surface);
    await vi.advanceTimersByTimeAsync(1000);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "open");
    flush();
    expect(content()).toBe(surface);
  });

  it("鼠标移出内容后按 closeDelay 关闭", async () => {
    renderCard({ defaultOpen: true, closeDelay: 50 });
    const surface = content()!;

    fireEvent.mouseLeave(surface);
    await vi.advanceTimersByTimeAsync(100);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("没有待关闭计时时移入内容不受影响", async () => {
    stubViewport();
    render(() => (
      <HoverCard defaultOpen>
        <HoverCardTrigger ref={stubTriggerRect}>悬停我</HoverCardTrigger>
        <HoverCardContent>卡片内容</HoverCardContent>
      </HoverCard>
    ));
    const surface = content()!;

    fireEvent.mouseEnter(surface);
    await vi.advanceTimersByTimeAsync(500);

    flush();

    expect(trigger()).toHaveAttribute("data-state", "open");
    flush();
    expect(content()).toBe(surface);
  });

  it("通过 style 传入对象时合并到浮层", () => {
    render(() => (
      <HoverCard defaultOpen>
        <HoverCardTrigger>悬停我</HoverCardTrigger>
        <HoverCardContent style={{ color: "red" }}>卡片内容</HoverCardContent>
      </HoverCard>
    ));

    flush();

    expect(content()!.style.color).toBe("red");
  });
});

describe("HoverCard - 退场动画", () => {
  it("打开后下一帧把 data-state 切到 open（等 placement 算好）", async () => {
    stubViewport();
    render(() => (
      <HoverCard defaultOpen>
        <HoverCardTrigger ref={stubTriggerRect}>悬停我</HoverCardTrigger>
        <HoverCardContent>卡片内容</HoverCardContent>
      </HoverCard>
    ));
    const surface = content()!;

    flush();

    expect(surface).toHaveAttribute("data-state", "closed");
    await vi.advanceTimersToNextFrame();
    flush();

    expect(surface).toHaveAttribute("data-state", "open");
  });

  it("关闭后只有 content 自身的 animationend 才卸载，子元素冒泡的不算", async () => {
    render(() => (
      <HoverCard defaultOpen closeDelay={50}>
        <HoverCardTrigger>悬停我</HoverCardTrigger>
        <HoverCardContent>
          <span data-testid="inner">卡片内容</span>
        </HoverCardContent>
      </HoverCard>
    ));
    const surface = content()!;

    fireEvent.pointerLeave(trigger());
    await vi.advanceTimersByTimeAsync(100);
    // 仍在挂载，等待退场动画
    flush();
    expect(content()).toBe(surface);

    // 子元素冒泡上来的 animationend：target 不是 content 自身，应被忽略
    fireEvent.animationEnd(document.querySelector('[data-testid="inner"]')!);
    flush();
    expect(content()).toBe(surface);

    fireEvent.animationEnd(surface);
    flush();
    expect(content()).toBeNull();
  });
});

describe("HoverCard - 受控模式与用户事件", () => {
  it("受控 open=false 时 hover 只回调，UI 不变", async () => {
    const onOpenChange = vi.fn();
    renderCard({ open: false, onOpenChange });

    fireEvent.pointerEnter(trigger());
    await vi.advanceTimersByTimeAsync(1000);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: expect.any(String) }),
    );
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("受控 open=true 时 blur 只回调，UI 不变", async () => {
    const onOpenChange = vi.fn();
    renderCard({ open: true, onOpenChange });

    fireEvent.blur(trigger());
    await vi.advanceTimersByTimeAsync(0);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
  });

  it("用户 onMouseEnter/onMouseLeave 与内部 keepOpen/requestClose 串联", async () => {
    const onMouseEnter = vi.fn();
    const onMouseLeave = vi.fn();
    renderCard({
      defaultOpen: true,
      contentProps: { onMouseEnter, onMouseLeave },
    });

    fireEvent.mouseEnter(content()!);
    flush();
    expect(onMouseEnter).toHaveBeenCalledTimes(1);

    fireEvent.mouseLeave(content()!);
    await vi.advanceTimersByTimeAsync(300);

    flush();

    expect(onMouseLeave).toHaveBeenCalledTimes(1);
    flush();
    expect(content()).toHaveAttribute("data-state", "closed");
  });

  it("用户自己的 onClick 不会被内部监听覆盖", () => {
    const onClick = vi.fn();
    renderCard({ triggerProps: { onClick } });

    fireEvent.click(trigger());

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("HoverCard - ChangeEventDetails", () => {
  it("hover 打开回调 reason=hover，cancel() 可否决", () => {
    const onOpenChange = vi.fn(
      (_open: boolean, details: { reason: string; cancel: () => void }) => {
        details.cancel();
      },
    );
    renderCard({ onOpenChange });
    flush();

    fireEvent.pointerEnter(trigger(), { pointerType: "mouse" });
    vi.advanceTimersByTime(700);
    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: "hover" }),
    );
    expect(content()).toBeNull();
  });
});
