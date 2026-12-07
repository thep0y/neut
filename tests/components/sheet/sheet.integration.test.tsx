import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Sheet } from "~/components/sheet/Sheet/Sheet";
import type { SheetProps } from "~/components/sheet/sheet.types";
import { SheetClose } from "~/components/sheet/SheetClose/SheetClose";
import { SheetContent } from "~/components/sheet/SheetContent/SheetContent";
import { SheetDescription } from "~/components/sheet/SheetDescription/SheetDescription";
import { SheetFooter } from "~/components/sheet/SheetFooter/SheetFooter";
import { SheetHeader } from "~/components/sheet/SheetHeader/SheetHeader";
import { SheetTitle } from "~/components/sheet/SheetTitle/SheetTitle";
import { SheetTrigger } from "~/components/sheet/SheetTrigger/SheetTrigger";

/**
 * Sheet 整机集成：真实组件树（Trigger + Content + Overlay + 各结构部件）。
 *
 * SheetContent 复用 DialogSurface：遮罩是 DialogOverlay（data-slot=dialog-overlay）、
 * Portal 是 DialogPortal，关闭后同样保留挂载直到退场动画（jsdom 不触发 animationend）。
 */
function Composed(
  props: {
    sheet?: SheetProps;
    side?: "left" | "right";
    triggerOnClick?: (event: MouseEvent) => void;
  } = {},
) {
  return (
    <Sheet
      open={props.sheet?.open}
      defaultOpen={props.sheet?.defaultOpen}
      onOpenChange={props.sheet?.onOpenChange}
      lockScroll={props.sheet?.lockScroll}
      dismissOnEscape={props.sheet?.dismissOnEscape}
    >
      <SheetTrigger onClick={props.triggerOnClick}>打开面板</SheetTrigger>
      <SheetContent side={props.side}>
        <SheetHeader>
          <SheetTitle>面板标题</SheetTitle>
          <SheetDescription>面板说明</SheetDescription>
        </SheetHeader>
        <p>正文</p>
        <SheetFooter>
          <SheetClose>关闭</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function trigger(): HTMLElement {
  return document.querySelector('[data-slot="sheet-trigger"]') as HTMLElement;
}

function content(): HTMLElement | null {
  return document.querySelector('[data-slot="sheet-content"]');
}

function surface(): HTMLElement {
  return content() as HTMLElement;
}

function overlay(): HTMLElement | null {
  return document.querySelector('[data-slot="dialog-overlay"]');
}

describe("sheet 集成 - 打开与关闭流程", () => {
  it("初始关闭：不渲染面板与遮罩，trigger 状态为 closed", () => {
    render(() => <Composed />);

    flush();

    expect(content()).toBeNull();
    flush();
    expect(overlay()).toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("用户 onClick preventDefault 时 trigger 不打开", async () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Composed
        sheet={{ onOpenChange }}
        triggerOnClick={(event) => event.preventDefault()}
      />
    ));
    const user = userEvent.setup();

    await user.click(trigger());
    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("点击 trigger 打开：渲染 dialog 与遮罩，并回调 onOpenChange(true)", async () => {
    const onOpenChange = vi.fn();
    render(() => <Composed sheet={{ onOpenChange }} />);
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(content()).not.toBeNull();
    flush();
    expect(overlay()).not.toBeNull();
    flush();
    expect(surface()).toHaveAttribute("role", "dialog");
    flush();
    expect(surface()).toHaveAttribute("data-slot", "sheet-content");
    flush();
    expect(surface()).toHaveAttribute("data-open", "true");
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
    flush();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("打开后结构子部件都渲染，且 aria 交叉引用成对", async () => {
    render(() => <Composed />);
    const user = userEvent.setup();

    await user.click(trigger());

    for (const slot of [
      "sheet-header",
      "sheet-title",
      "sheet-description",
      "sheet-footer",
      "sheet-close",
    ]) {
      flush();
      expect(document.querySelector(`[data-slot="${slot}"]`)).not.toBeNull();
    }

    const title = document.querySelector('[data-slot="sheet-title"]')!;
    const description = document.querySelector(
      '[data-slot="sheet-description"]',
    )!;
    flush();
    expect(surface().getAttribute("aria-labelledby")).toBe(title.id);
    flush();
    expect(surface().getAttribute("aria-describedby")).toBe(description.id);
  });

  it("side 变体写进 data-side", async () => {
    render(() => <Composed side="left" />);
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(surface()).toHaveAttribute("data-side", "left");
  });

  it("点击遮罩关闭，关闭后保留挂载直到退场动画结束", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed sheet={{ defaultOpen: true, onOpenChange }} />);
    const mounted = content();

    fireEvent.click(overlay() as HTMLElement);

    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
    flush();
    expect(surface()).toHaveAttribute("data-open", "false");
    flush();
    expect(content()).toBe(mounted);
  });

  it("遮罩上的 pointerdown + click 真实序列只触发一次关闭回调", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed sheet={{ defaultOpen: true, onOpenChange }} />);

    fireEvent.pointerDown(overlay() as HTMLElement);
    fireEvent.click(overlay() as HTMLElement);

    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it("派发 animationend 后内容与遮罩被卸载", () => {
    render(() => <Composed sheet={{ defaultOpen: true }} />);
    const mounted = content()!;

    fireEvent.click(overlay() as HTMLElement);
    flush();
    fireEvent.animationEnd(mounted);

    flush();

    expect(content()).toBeNull();
    flush();
    expect(overlay()).toBeNull();
  });

  it("打开状态下 animationend 不会卸载", () => {
    render(() => <Composed sheet={{ defaultOpen: true }} />);

    fireEvent.animationEnd(surface());

    flush();

    expect(content()).not.toBeNull();
  });

  it("点击 SheetClose 关闭面板", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed sheet={{ defaultOpen: true, onOpenChange }} />);

    fireEvent.click(
      document.querySelector('[data-slot="sheet-close"]') as HTMLElement,
    );

    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("showCloseButton=false 时不渲染关闭按钮", () => {
    render(() => (
      <Sheet defaultOpen>
        <SheetContent showCloseButton={false}>正文</SheetContent>
      </Sheet>
    ));

    flush();

    expect(document.querySelector('[data-slot="sheet-close"]')).toBeNull();
  });

  it("浮层标记 aria-modal=true 且可编程聚焦（继承 DialogSurface 的修复）", () => {
    render(() => <Composed sheet={{ defaultOpen: true }} />);

    flush();

    expect(surface()).toHaveAttribute("aria-modal", "true");
    flush();
    expect(surface()).toHaveAttribute("tabindex", "-1");
  });

  it("按 Escape 关闭面板（回归：Dialog 此前没有 Escape 处理）", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed sheet={{ defaultOpen: true, onOpenChange }} />);

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("浮层内已经 preventDefault 的 Escape 不再重复关闭", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed sheet={{ defaultOpen: true, onOpenChange }} />);
    const panel = surface();
    panel.addEventListener("keydown", (event) => event.preventDefault());

    fireEvent.keyDown(panel, { key: "Escape", cancelable: true });

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("sheet 集成 - 受控与非受控", () => {
  it("非受控：defaultOpen 初始化 + 交互写内部状态", () => {
    render(() => <Composed sheet={{ defaultOpen: true }} />);
    flush();
    expect(content()).not.toBeNull();

    fireEvent.click(overlay() as HTMLElement);
    flush();
    expect(surface()).toHaveAttribute("data-open", "false");
  });

  it("受控 open=false：点击 trigger 只回调，UI 不变", async () => {
    const onOpenChange = vi.fn();
    render(() => <Composed sheet={{ open: false, onOpenChange }} />);
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(content()).toBeNull();
  });

  it("受控 open=true：点击遮罩只回调，面板不消失", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed sheet={{ open: true, onOpenChange }} />);

    fireEvent.click(overlay() as HTMLElement);

    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    flush();
    expect(content()).not.toBeNull();
    flush();
    expect(surface()).toHaveAttribute("data-open", "true");
  });

  it("外部回写受控值后 UI 跟随", async () => {
    const [open, setOpen] = createSignal(false);
    render(() => (
      <Sheet open={open()} onOpenChange={setOpen}>
        <SheetTrigger>打开面板</SheetTrigger>
        <SheetContent>正文</SheetContent>
      </Sheet>
    ));

    flush();

    expect(content()).toBeNull();

    setOpen(true);
    await Promise.resolve();

    flush();

    expect(content()).not.toBeNull();
  });
});

describe("sheet 集成 - 根节点与滚动锁定", () => {
  it("根节点是 data-slot=sheet 的容器", () => {
    render(() => <Composed />);

    flush();

    expect(document.querySelector('[data-slot="sheet"]')).toBeInTheDocument();
    flush();
    expect(document.querySelector('[data-slot="dialog"]')).toBeNull();
  });

  it("关闭时保持滚动锁定，退场动画结束后才释放", () => {
    render(() => <Composed sheet={{ defaultOpen: true }} />);

    flush();
    expect(document.body.style.overflowY).toBe("hidden");

    fireEvent.click(overlay() as HTMLElement);
    flush();

    // 退场动画期间正文滚动条不能提前出现（否则关闭瞬间会闪一下/页面位移）
    expect(document.body.style.overflowY).toBe("hidden");

    fireEvent.animationEnd(content()!);
    flush();

    expect(document.body.style.overflowY).toBe("");
  });

  it("lockScroll=false 时不锁文档滚动，默认锁住", () => {
    const { unmount } = render(() => (
      <Composed sheet={{ defaultOpen: true, lockScroll: false }} />
    ));
    flush();
    expect(document.body.style.overflowY).toBe("");

    unmount();
    render(() => <Composed sheet={{ defaultOpen: true }} />);
    flush();
    expect(document.body.style.overflowY).toBe("hidden");
  });
});
