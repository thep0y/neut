import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createEffect, createSignal, flush, Show } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dialog } from "~/components/dialog/Dialog/Dialog";
import { DialogContent } from "~/components/dialog/DialogContent/DialogContent";
import { DialogTitle } from "~/components/dialog/DialogTitle/DialogTitle";
import { DialogTrigger } from "~/components/dialog/DialogTrigger/DialogTrigger";
import { usePopoverContext } from "~/components/popover";
import { Popover } from "~/components/popover/Popover/Popover";
import { PopoverContent } from "~/components/popover/PopoverContent/PopoverContent";
import { PopoverTrigger } from "~/components/popover/PopoverTrigger/PopoverTrigger";
import { PopoverDescription } from "~/components/popover/PopoverDescription/PopoverDescription";
import { PopoverHeader } from "~/components/popover/PopoverHeader/PopoverHeader";
import { PopoverTitle } from "~/components/popover/PopoverTitle/PopoverTitle";
import type { PopoverChangeEventDetails } from "~/components/popover/Popover/Popover.types";

/**
 * Popover 集成测试。
 *
 * Root 只管状态（受控/非受控、disabled、modal、lockScroll），
 * Trigger 用 addEventListener 挂事件（不占用 onClick prop），
 * Content 负责定位 + 点击外部/Escape 关闭。
 *
 * jsdom 不做布局，`getBoundingClientRect` 全为 0，定位本身已被 positioner
 * 的单测覆盖；这里聚焦状态流转、ARIA 与事件语义。
 */
function renderPopover(
  props: {
    defaultOpen?: boolean;
    open?: boolean;
    onOpenChange?: (open: boolean, details: PopoverChangeEventDetails) => void;
    disabled?: boolean;
    modal?: boolean;
    lockScroll?: boolean;
    triggerProps?: Record<string, unknown>;
  } = {},
) {
  return render(() => (
    <Popover
      defaultOpen={props.defaultOpen}
      open={props.open}
      onOpenChange={props.onOpenChange}
      disabled={props.disabled}
      modal={props.modal}
      lockScroll={props.lockScroll}
    >
      <PopoverTrigger {...props.triggerProps}>打开</PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>标题</PopoverTitle>
          <PopoverDescription>描述</PopoverDescription>
        </PopoverHeader>
        <p>内容</p>
      </PopoverContent>
    </Popover>
  ));
}

function trigger(): HTMLElement {
  return document.querySelector('[data-slot="popover-trigger"]') as HTMLElement;
}

function content(): HTMLElement | null {
  return document.querySelector('[data-slot="popover-content"]');
}

/** jsdom 不触发 CSS animation；手动派发 animationend 走完 Presence 退场。 */
function finishExit() {
  const el = content();
  if (el) fireEvent.animationEnd(el);
  flush();
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Popover - 基础状态", () => {
  it("默认关闭：不渲染 content", () => {
    renderPopover();

    flush();

    expect(content()).toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("defaultOpen 时初始打开", () => {
    renderPopover({ defaultOpen: true });

    flush();

    expect(content()).toBeInTheDocument();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
  });

  it("点击 trigger 打开", async () => {
    const onOpenChange = vi.fn();
    renderPopover({ onOpenChange });
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(content()).toBeInTheDocument();
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it("用户 onClick / onKeyDown preventDefault 时不打开", async () => {
    renderPopover({
      triggerProps: {
        onClick: (event: MouseEvent) => event.preventDefault(),
        onKeyDown: (event: KeyboardEvent) => event.preventDefault(),
      },
    });
    const user = userEvent.setup();

    await user.click(trigger());
    flush();
    expect(content()).toBeNull();

    fireEvent.keyDown(trigger(), { key: "Enter" });
    flush();
    expect(content()).toBeNull();
  });

  it("再次点击 trigger 关闭（toggle）", async () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });
    const user = userEvent.setup();

    await user.click(trigger());

    flush();
    finishExit();

    expect(content()).toBeNull();
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it("disabled 时点击不打开", async () => {
    const onOpenChange = vi.fn();
    renderPopover({ disabled: true, onOpenChange });
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(content()).toBeNull();
    flush();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("disabled 时 trigger 带原生 disabled 属性", () => {
    renderPopover({ disabled: true });

    flush();

    expect(trigger()).toBeDisabled();
  });
});

describe("Popover - ARIA", () => {
  it("trigger 有 aria-haspopup=dialog", () => {
    renderPopover();

    flush();

    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("关闭时 aria-expanded=false 且无 aria-controls", () => {
    renderPopover();

    flush();

    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    flush();
    expect(trigger()).not.toHaveAttribute("aria-controls");
  });

  it("打开时 aria-expanded=true 且 aria-controls 指向 content", () => {
    renderPopover({ defaultOpen: true });

    flush();

    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    flush();
    expect(trigger()).toHaveAttribute("aria-controls", content()!.id);
  });

  it("content 是 role=dialog", () => {
    renderPopover({ defaultOpen: true });

    flush();

    expect(content()).toHaveAttribute("role", "dialog");
  });

  it("content 带 data-side / data-align（data-side 反映最终 placement）", () => {
    renderPopover({ defaultOpen: true });

    // jsdom 视口尺寸为 0，flip middleware 会把 bottom 翻成 top；
    // 因此这里断言的是"data-side 始终是合法的物理方向"这一契约，
    // 而不是"等于请求的 side"（后者需要真实布局，见 TESTING.md §8）。
    flush();
    expect(["top", "right", "bottom", "left"]).toContain(
      content()!.getAttribute("data-side"),
    );
    flush();
    expect(content()).toHaveAttribute("data-align", "center");
  });

  it("align=start 时 data-align 为 start", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent align="start">内容</PopoverContent>
      </Popover>
    ));

    flush();

    expect(content()).toHaveAttribute("data-align", "start");
  });

  it("外层定位容器带 data-placement", () => {
    renderPopover({ defaultOpen: true });

    const outer = content()!.parentElement!;
    flush();
    expect(["top", "right", "bottom", "left"]).toContain(
      outer.getAttribute("data-placement"),
    );
  });

  it("trigger 带 data-slot", () => {
    renderPopover();

    flush();

    expect(trigger()).toHaveAttribute("data-slot", "popover-trigger");
  });

  it("content 带 data-slot", () => {
    renderPopover({ defaultOpen: true });

    flush();

    expect(content()).toHaveAttribute("data-slot", "popover-content");
  });
});

describe("Popover - 关闭行为", () => {
  it("按 Escape 关闭", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it("点击外部关闭", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });

    const outside = document.createElement("div");
    document.body.appendChild(outside);
    fireEvent.pointerDown(outside);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it("外部 pointerdown 不被 document capture 监听吞掉", () => {
    renderPopover({ defaultOpen: true });

    const outside = document.createElement("div");
    document.body.appendChild(outside);
    const handler = vi.fn();
    outside.addEventListener("pointerdown", handler);

    fireEvent.pointerDown(outside);

    flush();

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("点击嵌套浮层内容不关闭父 Popover", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });

    const nested = document.createElement("div");
    nested.dataset.slot = "select-content";
    document.body.appendChild(nested);

    fireEvent.pointerDown(nested);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("点击 trigger 内部不触发外部关闭", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });

    fireEvent.pointerDown(trigger());

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("点击 content 内部不关闭", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });

    fireEvent.pointerDown(content()!);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("关闭状态下按 Escape 不触发回调", () => {
    const onOpenChange = vi.fn();
    renderPopover({ onOpenChange });

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("关闭状态下点击外部不触发回调", () => {
    const onOpenChange = vi.fn();
    renderPopover({ onOpenChange });

    const outside = document.createElement("div");
    document.body.appendChild(outside);
    fireEvent.pointerDown(outside);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("Popover - 受控模式", () => {
  it("受控 open=false 时点击只回调，UI 不变", async () => {
    const onOpenChange = vi.fn();
    renderPopover({ open: false, onOpenChange });
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: expect.any(String) }),
    );
    flush();
    expect(content()).toBeNull();
  });

  it("受控 open=true 时 Escape 只回调，UI 不变", () => {
    const onOpenChange = vi.fn();
    renderPopover({ open: true, onOpenChange });

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
    flush();
    expect(content()).toBeInTheDocument();
  });

  it("外部回写受控值后 UI 跟随", async () => {
    const [open, setOpen] = createSignal(false);
    render(() => (
      <Popover open={open()} onOpenChange={setOpen}>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>内容</PopoverContent>
      </Popover>
    ));

    flush();

    expect(content()).toBeNull();

    setOpen(true);
    await Promise.resolve();

    flush();

    expect(content()).toBeInTheDocument();

    setOpen(false);
    await Promise.resolve();

    flush();
    finishExit();

    expect(content()).toBeNull();
  });
});

describe("Popover - Trigger 键盘", () => {
  it.each(["ArrowDown", "ArrowUp", "Enter", " "])("关闭时按 %s 打开", (key) => {
    const onOpenChange = vi.fn();
    renderPopover({ onOpenChange });

    fireEvent.keyDown(trigger(), { key });

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it("关闭时按字母不打开", () => {
    const onOpenChange = vi.fn();
    renderPopover({ onOpenChange });

    fireEvent.keyDown(trigger(), { key: "a" });

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("打开时按 Escape 关闭", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });

    fireEvent.keyDown(trigger(), { key: "Escape" });

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it("disabled 时键盘不打开", () => {
    const onOpenChange = vi.fn();
    renderPopover({ disabled: true, onOpenChange });

    fireEvent.keyDown(trigger(), { key: "Enter" });

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("用户的 onClick 与内部 toggle 不互相覆盖", async () => {
    const onClick = vi.fn();
    const onOpenChange = vi.fn();
    renderPopover({ onOpenChange, triggerProps: { onClick } });
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    // 内部 toggle 仍然生效（addEventListener 不占用 onClick prop）
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });
});

describe("Popover - 内容子组件", () => {
  it("Title / Description / Header 渲染并可查询", () => {
    renderPopover({ defaultOpen: true });

    flush();

    expect(
      document.querySelector('[data-slot="popover-title"]'),
    ).toBeInTheDocument();
    flush();
    expect(
      document.querySelector('[data-slot="popover-description"]'),
    ).toBeInTheDocument();
    flush();
    expect(
      document.querySelector('[data-slot="popover-header"]'),
    ).toBeInTheDocument();
  });

  it("Title / Description 自动关联到 dialog 的 aria-labelledby / describedby，modal 时输出 aria-modal", () => {
    renderPopover({ defaultOpen: true, modal: true });
    flush();

    const title = document.querySelector('[data-slot="popover-title"]')!;
    const description = document.querySelector(
      '[data-slot="popover-description"]',
    )!;
    const surface = content()!;
    expect(surface).toHaveAttribute("aria-labelledby", title.id);
    expect(surface).toHaveAttribute("aria-describedby", description.id);
    expect(surface).toHaveAttribute("aria-modal", "true");
  });

  it("Title / Description 传入自定义 id 时按自定义 id 关联", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle id="custom-title">标题</PopoverTitle>
          <PopoverDescription id="custom-description">描述</PopoverDescription>
        </PopoverContent>
      </Popover>
    ));
    flush();

    expect(content()).toHaveAttribute("aria-labelledby", "custom-title");
    expect(content()).toHaveAttribute("aria-describedby", "custom-description");
    expect(content()).not.toHaveAttribute("aria-modal");
  });

  it("内容区域渲染 children", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>自定义内容</PopoverContent>
      </Popover>
    ));

    flush();

    expect(content()).toHaveTextContent("自定义内容");
  });

  it("自定义 class 被合并到 content", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent class="my-popover">内容</PopoverContent>
      </Popover>
    ));

    flush();

    expect(content()).toHaveClass("my-popover");
  });

  it("用户传入的 style 与 transform-origin 合并且不丢失", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent style={{ color: "red" }}>内容</PopoverContent>
      </Popover>
    ));

    const el = content() as HTMLElement;
    flush();
    expect(el.style.color).toBe("red");
    flush();
    expect(el.style.transformOrigin).not.toBe("");
  });
});

describe("Popover - 上下文约束", () => {
  it("PopoverTrigger 脱离 Popover 时抛出中文错误", () => {
    flush();
    expect(() => render(() => <PopoverTrigger>打开</PopoverTrigger>)).toThrow(
      "<PopoverTrigger> 必须渲染在 <Popover> 内部",
    );
  });

  it("PopoverContent 脱离 Popover 时抛出中文错误", () => {
    flush();
    expect(() => render(() => <PopoverContent>内容</PopoverContent>)).toThrow(
      "<PopoverContent> 必须渲染在 <Popover> 内部",
    );
  });
});

describe("popover - 事件目标不是元素时按外部处理（回归）", () => {
  it("在 document 上派发 pointerdown（target 不是 Element）也会关闭", () => {
    // `target instanceof Element ? target : target?.parentElement` 的 false 侧：
    // 事件 target 可能是 document / 文本节点，此时要回退到 parentElement
    // （document.parentElement 为 null，因此按"外部"处理并关闭）
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });

    fireEvent.pointerDown(document);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it("target 是元素时走元素分支并同样按外部处理", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });
    const outside = document.createElement("div");
    document.body.appendChild(outside);

    fireEvent.pointerDown(outside);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });
});

describe("popover - disabled 守卫（回归）", () => {
  it("disabled 时点击 trigger 不打开（回调不被调用）", () => {
    // Trigger 用 addEventListener 挂的是**原生**监听（不经 Solid 委托），
    // 所以禁用按钮上的 click 依然会进入处理器，`if (disabled()) return` 这一侧可达。
    const onOpenChange = vi.fn();
    renderPopover({ disabled: true, onOpenChange });

    fireEvent.click(trigger());

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
    flush();
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull();
  });

  it("disabled 时 toggle 路径同样被守卫拦住", () => {
    const onOpenChange = vi.fn();
    renderPopover({ disabled: true, defaultOpen: true, onOpenChange });

    fireEvent.click(trigger());

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("popover - 触发器上的 Escape（回归）", () => {
  it("打开状态下在 trigger 上按 Escape 会关闭，并阻止冒泡", () => {
    // onKeyDown 里 `if (!ctx.open()) { ...; return; }` 之后才是 Escape 分支——
    // 即"已打开且焦点还在 trigger 上"时才走这里。这是另一条关闭路径：
    // 焦点没进浮层时不会再触发 Content 上的 document 级 Escape 监听。
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });
    const el = trigger();
    el.focus();

    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    const stopSpy = vi.spyOn(event, "stopPropagation");
    el.dispatchEvent(event);

    flush();

    expect(stopSpy).toHaveBeenCalled();
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });
});

describe("popover - 打开状态下按其它按键（回归）", () => {
  it("已打开时在 trigger 上按非 Escape 键不做任何事", () => {
    // onKeyDown 在"已打开"分支里只处理 Escape；其它按键走 `key === "Escape"`
    // 的 false 侧（此前没有被覆盖）。这里断言它既不关闭也不重新打开。
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });
    const el = trigger();
    el.focus();

    fireEvent.keyDown(el, { key: "a" });
    fireEvent.keyDown(el, { key: "ArrowDown" });

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
    flush();
    expect(content()).toBeInTheDocument();
  });
});

describe("Popover - 关闭还焦", () => {
  it("Escape 关闭后焦点还给 trigger", () => {
    renderPopover({ defaultOpen: true });
    flush();

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    expect(document.activeElement).toBe(trigger());
  });
});

describe("Popover - 无 trigger 的受控关闭", () => {
  it("没有 reference 时关闭不抛错也不聚焦", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverContent>内容</PopoverContent>
      </Popover>
    ));
    flush();

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    expect(content()).not.toBeNull();
  });
});

describe("Popover - Presence 与 modal 焦点", () => {
  it("关闭后保留挂载，animationend 后才卸载", async () => {
    renderPopover({ defaultOpen: true });

    await nextFrame();
    flush();

    const el = content()!;
    expect(el).toHaveAttribute("data-open");

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    expect(content()).toBe(el);
    expect(el).toHaveAttribute("data-closed");

    fireEvent.animationEnd(el);
    flush();

    expect(content()).toBeNull();
  });

  it("modal 时 content 可聚焦且打开后焦点进入", async () => {
    renderPopover({ defaultOpen: true, modal: true });

    await nextFrame();
    flush();

    expect(content()).toHaveAttribute("tabindex", "-1");
    expect(content()).toHaveFocus();
  });

  it("非 modal 时 content 不可聚焦也不抢焦点", async () => {
    renderPopover({ defaultOpen: true });

    await nextFrame();
    flush();

    expect(content()).not.toHaveAttribute("tabindex");
    expect(content()).not.toHaveFocus();
  });

  it("modal 内已有焦点时不抢焦点", async () => {
    render(() => (
      <Popover defaultOpen modal>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>
          <button type="button" data-testid="inner">
            内部按钮
          </button>
        </PopoverContent>
      </Popover>
    ));
    const inner = document.querySelector<HTMLElement>('[data-testid="inner"]')!;
    inner.focus();

    await nextFrame();
    flush();

    expect(document.activeElement).toBe(inner);
  });

  it("modal 打开时 Tab 在浮层内循环", async () => {
    renderPopover({ defaultOpen: true, modal: true });

    await nextFrame();
    flush();

    const el = content()!;
    el.focus();
    fireEvent.keyDown(el, { key: "Tab" });

    // 内容里没有可聚焦元素时，Tab 被拦截并让焦点留在浮层本身。
    expect(document.activeElement).toBe(el);
  });
});

describe("Popover - ChangeEventDetails", () => {
  it("trigger 点击回调 trigger-press 与原生事件", () => {
    const onOpenChange = vi.fn();
    renderPopover({ onOpenChange });

    fireEvent.click(trigger());
    flush();

    const [open, details] = onOpenChange.mock.calls[0]!;
    expect(open).toBe(true);
    expect(details.reason).toBe("trigger-press");
    expect(details.event).toBeInstanceOf(Event);
  });

  it("外部 pointerdown 回调 outside-press", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });
    flush();

    const outside = document.createElement("div");
    document.body.appendChild(outside);
    fireEvent.pointerDown(outside);
    flush();

    const [open, details] = onOpenChange.mock.calls[0]!;
    expect(open).toBe(false);
    expect(details.reason).toBe("outside-press");
    outside.remove();
  });

  it("Escape 回调 escape-key", () => {
    const onOpenChange = vi.fn();
    renderPopover({ defaultOpen: true, onOpenChange });
    flush();

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
  });

  it("details.cancel() 可以否决打开", () => {
    let seen: PopoverChangeEventDetails | undefined;
    renderPopover({
      onOpenChange: (_open, details) => {
        seen = details;
        details.cancel();
      },
    });

    fireEvent.click(trigger());
    flush();

    expect(seen?.isCanceled).toBe(true);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("PopoverContent - 原生属性与 onKeyDown 组合", () => {
  it("透传 aria-label / role，并先执行用户 onKeyDown", () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => event.preventDefault());

    render(() => (
      <Popover defaultOpen modal>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent
          aria-label="设置面板"
          role="region"
          onKeyDown={onKeyDown}
        >
          内容
        </PopoverContent>
      </Popover>
    ));

    flush();

    const el = content()!;
    expect(el.getAttribute("aria-label")).toBe("设置面板");
    expect(el.getAttribute("role")).toBe("region");

    fireEvent.keyDown(el, { key: "Escape" });
    flush();

    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });
});

describe("Popover - 异步 onOpenChange", () => {
  it("async 回调不会阻止内部 open 状态提交", async () => {
    const onOpenChange = vi.fn(async () => {
      await Promise.resolve();
    });
    renderPopover({ onOpenChange });

    fireEvent.click(trigger());
    await Promise.resolve();
    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(content()).not.toBeNull();
  });
});

describe("Popover - defaultOpen 一次性快照", () => {
  it("父级用 signal 传 defaultOpen 时无未跟踪读取诊断，且后续变化不覆盖本地状态", async () => {
    const [defaultOpen, setDefaultOpen] = createSignal(true);
    const user = userEvent.setup();

    render(() => (
      <Popover defaultOpen={defaultOpen()}>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>内容</PopoverContent>
      </Popover>
    ));
    flush();

    expect(content()).toBeInTheDocument();

    // defaultOpen 只是初始种子：父级后续变化不能覆盖已经落地的本地状态。
    setDefaultOpen(false);
    flush();
    expect(content()).toBeInTheDocument();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");

    await user.click(trigger());
    flush();
    finishExit();
    expect(content()).toBeNull();

    setDefaultOpen(true);
    flush();
    expect(content()).toBeNull();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("Popover - 自定义内容 id", () => {
  it("PopoverContent 的自定义 id 落到内容上，trigger 的 aria-controls 指向它", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent id="settings-popover">
          <PopoverTitle id="settings-title">设置</PopoverTitle>
        </PopoverContent>
      </Popover>
    ));
    flush();

    const surface = content()!;
    expect(surface.id).toBe("settings-popover");
    expect(trigger()).toHaveAttribute("aria-controls", "settings-popover");
    expect(surface).toHaveAttribute("aria-labelledby", "settings-title");
  });

  it("内容 id 响应式变化时，内容与 trigger 的 aria-controls 一起更新", () => {
    const [contentId, setContentId] = createSignal<string | undefined>(
      "popover-a",
    );
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent id={contentId()}>内容</PopoverContent>
      </Popover>
    ));
    flush();
    expect(content()!.id).toBe("popover-a");
    expect(trigger()).toHaveAttribute("aria-controls", "popover-a");

    setContentId("popover-b");
    flush();
    expect(content()!.id).toBe("popover-b");
    expect(trigger()).toHaveAttribute("aria-controls", "popover-b");

    // 清空自定义 id 后回到自动生成 id，两边仍保持一致。
    setContentId(undefined);
    flush();
    const autoId = content()!.id;
    expect(autoId).toMatch(/^popover-/);
    expect(trigger()).toHaveAttribute("aria-controls", autoId);
  });

  it("关闭动画结束卸载后重新打开，仍使用自定义 id 且 aria-controls 指向新内容", async () => {
    render(() => (
      <Popover modal>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent id="reopen-popover">内容</PopoverContent>
      </Popover>
    ));
    const user = userEvent.setup();
    flush();

    await user.click(trigger());
    flush();
    const first = content()!;
    expect(first.id).toBe("reopen-popover");
    expect(trigger()).toHaveAttribute("aria-controls", "reopen-popover");

    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    fireEvent.animationEnd(first);
    flush();
    expect(content()).toBeNull();

    await user.click(trigger());
    flush();
    const second = content()!;
    expect(second).not.toBe(first);
    expect(second.id).toBe("reopen-popover");
    expect(trigger()).toHaveAttribute("aria-controls", "reopen-popover");
  });
});

describe("Popover - Title / Description 响应式 id", () => {
  it("id 响应式变化时 DOM id 与 aria 关联一起更新，清空后回退到自动 id", () => {
    const [titleId, setTitleId] = createSignal<string | undefined>(undefined);
    const [descriptionId, setDescriptionId] = createSignal<string | undefined>(
      "desc-a",
    );
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle id={titleId()}>标题</PopoverTitle>
          <PopoverDescription id={descriptionId()}>描述</PopoverDescription>
        </PopoverContent>
      </Popover>
    ));
    flush();

    const title = document.querySelector('[data-slot="popover-title"]')!;
    const description = document.querySelector(
      '[data-slot="popover-description"]',
    )!;
    const generatedTitleId = title.id;
    expect(generatedTitleId).toMatch(/^popover-title-/);
    expect(content()).toHaveAttribute("aria-labelledby", generatedTitleId);
    expect(description.id).toBe("desc-a");
    expect(content()).toHaveAttribute("aria-describedby", "desc-a");

    setTitleId("title-b");
    setDescriptionId("desc-b");
    flush();
    expect(title.id).toBe("title-b");
    expect(content()).toHaveAttribute("aria-labelledby", "title-b");
    expect(description.id).toBe("desc-b");
    expect(content()).toHaveAttribute("aria-describedby", "desc-b");

    setTitleId(undefined);
    setDescriptionId(undefined);
    flush();
    expect(title.id).toBe(generatedTitleId);
    expect(content()).toHaveAttribute("aria-labelledby", generatedTitleId);
    expect(description.id).toMatch(/^popover-description-/);
    expect(content()).toHaveAttribute("aria-describedby", description.id);
  });

  it("Title / Description 卸载时清理 aria-labelledby / aria-describedby", () => {
    const [mounted, setMounted] = createSignal(true);
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>
          <Show when={mounted()}>
            <PopoverHeader>
              <PopoverTitle>标题</PopoverTitle>
              <PopoverDescription>描述</PopoverDescription>
            </PopoverHeader>
          </Show>
        </PopoverContent>
      </Popover>
    ));
    flush();
    const surface = content()!;
    expect(surface).toHaveAttribute("aria-labelledby");
    expect(surface).toHaveAttribute("aria-describedby");

    setMounted(false);
    flush();
    expect(surface).not.toHaveAttribute("aria-labelledby");
    expect(surface).not.toHaveAttribute("aria-describedby");
  });
});

describe("PopoverContent - 内部语义属性保护", () => {
  it("用户传入的 aria-modal / tabindex / data-* 不能覆盖内部语义", async () => {
    render(() => (
      <Popover defaultOpen modal>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent
          aria-modal="false"
          tabindex={0}
          data-slot="custom-slot"
          data-open="custom-open"
          data-closed="custom-closed"
          data-side="custom-side"
          data-align="custom-align"
        >
          内容
        </PopoverContent>
      </Popover>
    ));
    await nextFrame();
    flush();

    const el = content()!;
    expect(el).toHaveAttribute("aria-modal", "true");
    expect(el).toHaveAttribute("tabindex", "-1");
    expect(el).toHaveAttribute("data-slot", "popover-content");
    expect(el).toHaveAttribute("data-open", "");
    expect(el).not.toHaveAttribute("data-closed");
    expect(["top", "right", "bottom", "left"]).toContain(
      el.getAttribute("data-side"),
    );
    expect(el).toHaveAttribute("data-align", "center");

    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(el).toHaveAttribute("data-closed", "");
    expect(el).not.toHaveAttribute("data-open");
  });

  it("非 modal 时用户 aria-modal / tabindex 仍不能改变内部语义", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent aria-modal="true" tabindex={0}>
          内容
        </PopoverContent>
      </Popover>
    ));
    flush();

    expect(content()).not.toHaveAttribute("aria-modal");
    expect(content()).not.toHaveAttribute("tabindex");
  });

  it("role、aria-label、aria-labelledby、aria-describedby 仍允许调用方覆盖", () => {
    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent
          role="region"
          aria-label="设置面板"
          aria-labelledby="custom-label"
          aria-describedby="custom-description"
        >
          <PopoverTitle>标题</PopoverTitle>
          <PopoverDescription>描述</PopoverDescription>
        </PopoverContent>
      </Popover>
    ));
    flush();

    const el = content()!;
    expect(el).toHaveAttribute("role", "region");
    expect(el).toHaveAttribute("aria-label", "设置面板");
    expect(el).toHaveAttribute("aria-labelledby", "custom-label");
    expect(el).toHaveAttribute("aria-describedby", "custom-description");
  });
});

describe("Popover - 关闭卸载后重开", () => {
  it("关闭动画结束后旧内容节点被卸载，重新打开时焦点落到新内容上", async () => {
    render(() => (
      <Popover modal>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>内容</PopoverContent>
      </Popover>
    ));
    const user = userEvent.setup();
    flush();

    await user.click(trigger());
    flush();
    await nextFrame();
    flush();

    const first = content()!;
    expect(first).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    fireEvent.animationEnd(first);
    flush();

    expect(content()).toBeNull();
    expect(first.isConnected).toBe(false);

    await user.click(trigger());
    flush();
    await nextFrame();
    flush();

    const second = content()!;
    expect(second).not.toBe(first);
    expect(second).toHaveFocus();
    expect(trigger()).toHaveAttribute("aria-controls", second.id);
  });
});

describe("Popover - 公开 context 兼容性", () => {
  it("usePopoverContext().contentId 仍是 string，并在 effect 中随自定义内容 id 响应式更新", () => {
    const [contentId, setContentId] = createSignal("public-id-a");
    let observed: unknown;
    function IdProbe() {
      const ctx = usePopoverContext("IdProbe");
      createEffect(
        () => ctx.contentId,
        (value) => {
          observed = value;
        },
      );
      return <span data-slot="popover-content-id-probe">{ctx.contentId}</span>;
    }

    render(() => (
      <Popover defaultOpen>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent id={contentId()}>
          <IdProbe />
        </PopoverContent>
      </Popover>
    ));
    flush();

    expect(typeof observed).toBe("string");
    expect(observed).toBe("public-id-a");
    expect(
      document.querySelector('[data-slot="popover-content-id-probe"]'),
    ).toHaveTextContent("public-id-a");

    setContentId("public-id-b");
    flush();
    expect(observed).toBe("public-id-b");
    expect(
      document.querySelector('[data-slot="popover-content-id-probe"]'),
    ).toHaveTextContent("public-id-b");
  });
});

/**
 * 模态 Popover 的背景 inert：锁由根组件在 open() && modal() 期间持有，
 * PopoverContent 仍只用 useFocusTrap 做 Tab 循环与还焦（不传 inertBackground）。
 */
describe("Popover - modal 背景 inert", () => {
  function hostContainer(): HTMLElement {
    return trigger().parentElement as HTMLElement;
  }

  /** PopoverContent 的外层定位容器是 Portal 到 body 的直接子节点。 */
  function portalHost(): HTMLElement {
    return content()!.parentElement as HTMLElement;
  }

  it("modal 打开时背景宿主 inert、popover portal 不被 inert，关闭后 inert 移除", async () => {
    renderPopover({ defaultOpen: true, modal: true });
    await nextFrame();
    flush();

    const host = hostContainer();
    const portal = portalHost();
    expect(content()).not.toBeNull();
    expect(host).toHaveAttribute("inert");
    expect(portal).not.toHaveAttribute("inert");
    expect(portal).toContainElement(content());

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    // 退场动画期间内容仍挂载，但 inert 已在 open=false 起点释放。
    expect(content()).not.toBeNull();
    expect(host).not.toHaveAttribute("inert");
    expect(portal).not.toHaveAttribute("inert");

    finishExit();
    expect(content()).toBeNull();
  });

  it("非 modal 打开时不会给背景宿主加 inert", async () => {
    renderPopover({ defaultOpen: true });
    await nextFrame();
    flush();

    expect(content()).not.toBeNull();
    expect(hostContainer()).not.toHaveAttribute("inert");
    expect(portalHost()).not.toHaveAttribute("inert");
  });

  it("Escape 关闭模态 Popover 后焦点还给 trigger，还焦时背景已解除 inert", async () => {
    renderPopover({ modal: true });
    const user = userEvent.setup();
    const triggerEl = trigger();
    const host = hostContainer();

    await user.click(triggerEl);
    flush();
    await nextFrame();
    flush();
    expect(content()).toHaveFocus();
    expect(host).toHaveAttribute("inert");

    let inertWhenFocused: boolean | undefined;
    triggerEl.addEventListener("focus", () => {
      inertWhenFocused = host.hasAttribute("inert");
    });

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    expect(inertWhenFocused).toBe(false);
    expect(host).not.toHaveAttribute("inert");
    expect(document.activeElement).toBe(triggerEl);
  });

  it("触发器关闭模态 Popover 后焦点还给 trigger，还焦时背景已解除 inert", async () => {
    renderPopover({ modal: true });
    const user = userEvent.setup();
    const triggerEl = trigger();
    const host = hostContainer();

    await user.click(triggerEl);
    flush();
    await nextFrame();
    flush();
    expect(content()).toHaveFocus();
    expect(host).toHaveAttribute("inert");

    let inertWhenFocused: boolean | undefined;
    triggerEl.addEventListener("focus", () => {
      inertWhenFocused = host.hasAttribute("inert");
    });

    // jsdom 不拦截 inert 上的点击；这里直接派发 click 触发 toggle 关闭，
    // 避免 user-event 先把焦点移到背景中的 trigger 干扰还焦顺序断言。
    fireEvent.click(triggerEl);
    flush();

    expect(inertWhenFocused).toBe(false);
    expect(host).not.toHaveAttribute("inert");
    expect(document.activeElement).toBe(triggerEl);
  });

  it("受控打开前焦点在 trigger 上，关闭时先释放 inert 再按 previousFocus 还焦", async () => {
    const [open, setOpen] = createSignal(false);
    render(() => (
      <Popover open={open()} modal>
        <PopoverTrigger>打开</PopoverTrigger>
        <PopoverContent>
          <button type="button">内部按钮</button>
        </PopoverContent>
      </Popover>
    ));
    const host = hostContainer();
    const triggerEl = trigger();
    triggerEl.focus();

    setOpen(true);
    flush();
    await nextFrame();
    flush();
    expect(host).toHaveAttribute("inert");
    expect(content()).toHaveFocus();

    let inertWhenFocused: boolean | undefined;
    triggerEl.addEventListener("focus", () => {
      inertWhenFocused = host.hasAttribute("inert");
    });

    setOpen(false);
    flush();

    expect(inertWhenFocused).toBe(false);
    expect(host).not.toHaveAttribute("inert");
    expect(document.activeElement).toBe(triggerEl);
  });

  it("模态 Popover 嵌套在 Dialog 内共享引用计数：关闭 Popover 不解除 Dialog 的 inert", async () => {
    render(() => (
      <div data-testid="app-host">
        <Dialog defaultOpen>
          <DialogTrigger>打开对话框</DialogTrigger>
          <DialogContent showCloseButton={false}>
            <DialogTitle>对话框标题</DialogTitle>
            <Popover defaultOpen modal>
              <PopoverTrigger>打开浮层</PopoverTrigger>
              <PopoverContent>浮层内容</PopoverContent>
            </Popover>
          </DialogContent>
        </Dialog>
      </div>
    ));
    flush();
    await nextFrame();
    flush();

    const host = document.querySelector<HTMLElement>(
      '[data-testid="app-host"]',
    )!.parentElement as HTMLElement;
    const dialogContent = document.querySelector<HTMLElement>(
      '[data-slot="dialog-content"]',
    )!;
    const dialogPortal = document.querySelector<HTMLElement>(
      '[data-slot="dialog-portal"]',
    )!;

    expect(host).toHaveAttribute("inert");
    expect(dialogPortal).not.toHaveAttribute("inert");
    expect(portalHost()).not.toHaveAttribute("inert");

    // 第一次 Escape 只关闭栈顶的 Popover；Dialog 仍打开，背景必须保持 inert。
    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(content()).not.toBeNull();
    expect(host).toHaveAttribute("inert");

    finishExit();
    expect(content()).toBeNull();
    expect(dialogContent).toBeInTheDocument();
    expect(host).toHaveAttribute("inert");

    // 第二次 Escape 关闭 Dialog：DialogSurface 跟随 show，退场结束才释放 inert。
    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(host).toHaveAttribute("inert");

    fireEvent.animationEnd(dialogContent);
    flush();
    expect(dialogContent).not.toBeInTheDocument();
    expect(host).not.toHaveAttribute("inert");
  });
});
