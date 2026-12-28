import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { Show, createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDialogContext } from "~/components/dialog/Dialog/Dialog.context";
import { Dialog } from "~/components/dialog/Dialog/Dialog";
import type { DialogProps } from "~/components/dialog/Dialog/Dialog.types";
import { useDialogContentContext } from "~/components/dialog/DialogContent/DialogContent.context";
import { DialogClose } from "~/components/dialog/DialogClose/DialogClose";
import { DialogContent } from "~/components/dialog/DialogContent/DialogContent";
import type { DialogContentProps } from "~/components/dialog/DialogContent/DialogContent.types";
import { DialogDescription } from "~/components/dialog/DialogDescription/DialogDescription";
import { DialogOverlay } from "~/components/dialog/DialogOverlay/DialogOverlay";
import { DialogFooter } from "~/components/dialog/DialogFooter/DialogFooter";
import { DialogHeader } from "~/components/dialog/DialogHeader/DialogHeader";
import { DialogTitle } from "~/components/dialog/DialogTitle/DialogTitle";
import { DialogTrigger } from "~/components/dialog/DialogTrigger/DialogTrigger";
import { DialogSurface } from "~/components/dialog/DialogSurface/DialogSurface";
import { Popover } from "~/components/popover/Popover/Popover";
import { PopoverContent } from "~/components/popover/PopoverContent/PopoverContent";
import { PopoverTrigger } from "~/components/popover/PopoverTrigger/PopoverTrigger";

/**
 * Dialog 集成测试。
 *
 * 与 Popover 的差异（也是本文件的重点）：
 * - Dialog 的关闭**保留挂载**直到退场动画结束（`onAnimationEnd` 卸载），
 *   因此 `show`（是否挂载）与 `open`（动画状态）是两个信号；
 * - `data-state` 由 open 驱动，`data-slot` 用于样式与选择器。
 *
 * jsdom 不触发真实的 CSS animationend，因此"动画结束后卸载"这一步
 * 需要手动派发 `animationend`。
 */

function renderDialog(
  props: {
    defaultOpen?: boolean;
    open?: boolean;
    onOpenChange?: DialogProps["onOpenChange"];
    lockScroll?: boolean;
    dismissOnEscape?: boolean;
    contentProps?: Partial<DialogContentProps>;
    triggerProps?: { onClick?: (event: MouseEvent) => void };
  } = {},
) {
  return render(() => (
    <Dialog
      defaultOpen={props.defaultOpen}
      open={props.open}
      onOpenChange={props.onOpenChange}
      lockScroll={props.lockScroll}
      dismissOnEscape={props.dismissOnEscape}
    >
      <DialogTrigger onClick={props.triggerProps?.onClick}>打开</DialogTrigger>
      <DialogContent
        showCloseButton={props.contentProps?.showCloseButton}
        dismissOnOverlayClick={props.contentProps?.dismissOnOverlayClick}
        overlayClass={props.contentProps?.overlayClass}
        class={props.contentProps?.class}
        onAnimationEnd={props.contentProps?.onAnimationEnd}
      >
        <DialogHeader>
          <DialogTitle>标题</DialogTitle>
          <DialogDescription>描述</DialogDescription>
        </DialogHeader>
        <p>正文</p>
        <DialogFooter>底部</DialogFooter>
      </DialogContent>
    </Dialog>
  ));
}

function trigger(): HTMLElement {
  return document.querySelector('[data-slot="dialog-trigger"]') as HTMLElement;
}

function content(): HTMLElement | null {
  return document.querySelector('[data-slot="dialog-content"]');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Dialog - Escape 层栈", () => {
  it("嵌套 Popover 打开时，第一次 Escape 只关 Popover", () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent>
          <DialogTitle>标题</DialogTitle>
          <Popover defaultOpen>
            <PopoverTrigger>打开浮层</PopoverTrigger>
            <PopoverContent>浮层内容</PopoverContent>
          </Popover>
        </DialogContent>
      </Dialog>
    ));

    flush();

    expect(
      document.querySelector('[data-slot="popover-content"]'),
    ).not.toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    const popoverEl = document.querySelector('[data-slot="popover-content"]');
    expect(popoverEl).not.toBeNull();
    if (popoverEl) fireEvent.animationEnd(popoverEl);
    flush();
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(trigger()).toHaveAttribute("data-state", "closed");
  });
});

describe("Dialog - 基础状态", () => {
  it("默认关闭：不渲染 content", () => {
    renderDialog();

    flush();

    expect(content()).toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
  });

  it("defaultOpen 时初始打开", () => {
    renderDialog({ defaultOpen: true });

    flush();

    expect(content()).toBeInTheDocument();
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
  });

  it("父级响应式传入 defaultOpen 时只取初始快照，后续变化不覆盖本地状态", async () => {
    const [defaultOpen, setDefaultOpen] = createSignal(false);
    render(() => (
      <Dialog defaultOpen={defaultOpen()}>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent>正文</DialogContent>
      </Dialog>
    ));
    flush();
    await Promise.resolve();

    // defaultOpen 只是初始种子：父级把它改成 true 不应替用户打开。
    setDefaultOpen(true);
    flush();
    await Promise.resolve();
    expect(content()).toBeNull();

    // 用户自己打开并关闭后，父级再改 defaultOpen 也不应重新打开或恢复状态。
    fireEvent.click(trigger());
    flush();
    expect(content()).toBeInTheDocument();
    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    flush();
    fireEvent.animationEnd(content()!);
    flush();
    expect(content()).toBeNull();

    setDefaultOpen(false);
    flush();
    setDefaultOpen(true);
    flush();
    await Promise.resolve();
    expect(content()).toBeNull();
  });

  it("点击 trigger 打开", async () => {
    const onOpenChange = vi.fn();
    renderDialog({ onOpenChange });
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(content()).toBeInTheDocument();
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("用户 onClick preventDefault 时 trigger 不打开", async () => {
    const onOpenChange = vi.fn();
    renderDialog({
      onOpenChange,
      triggerProps: { onClick: (event) => event.preventDefault() },
    });
    const user = userEvent.setup();

    await user.click(trigger());
    flush();

    expect(content()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("trigger 已打开时点击不再切换（Dialog 只负责打开）", async () => {
    const onOpenChange = vi.fn();
    renderDialog({ defaultOpen: true, onOpenChange });
    const user = userEvent.setup();

    await user.click(trigger());

    // 与 Popover 不同：DialogTrigger 只打开，不做 toggle
    flush();
    expect(onOpenChange).not.toHaveBeenCalled();
    flush();
    expect(content()).toBeInTheDocument();
  });

  it("关闭后保留挂载，直到动画结束才卸载", () => {
    const onOpenChange = vi.fn();
    renderDialog({ defaultOpen: true, onOpenChange });
    const surface = content()!;

    // 关闭方式：Escape / DialogClose / 点击 overlay
    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
    // 仍在挂载中，等待退场动画
    flush();
    expect(content()).toBe(surface);
  });

  it("派发 animationend 后节点被卸载", () => {
    renderDialog({ defaultOpen: true });
    const surface = content()!;

    // 先关闭让 open=false，此时 animationend 才会触发卸载
    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    flush();
    fireEvent.animationEnd(surface);

    flush();

    expect(content()).toBeNull();
  });

  it("没有 animationend 时 300ms 兜底卸载", () => {
    vi.useFakeTimers();
    try {
      renderDialog({ defaultOpen: true });
      fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

      flush();

      expect(content()).not.toBeNull();
      vi.advanceTimersByTime(300);
      flush();
      expect(content()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("兜底等待期间重新打开会取消卸载", () => {
    vi.useFakeTimers();
    try {
      renderDialog({ defaultOpen: true });
      fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
      vi.advanceTimersByTime(100);

      fireEvent.click(trigger());
      vi.advanceTimersByTime(300);

      flush();

      expect(content()).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("子元素的 animationend 不会提前卸载整层", () => {
    renderDialog({ defaultOpen: true });
    const surface = content()!;
    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

    const child = document.createElement("span");
    surface.appendChild(child);
    child.dispatchEvent(new Event("animationend", { bubbles: true }));

    flush();

    expect(content()).toBe(surface);
    fireEvent.animationEnd(surface);
    flush();
    expect(content()).toBeNull();
  });

  it("打开状态下 animationend 不会卸载节点", () => {
    renderDialog({ defaultOpen: true });

    fireEvent.animationEnd(content()!);

    flush();

    expect(content()).toBeInTheDocument();
  });

  it("trigger 带 data-slot 与 aria-haspopup", () => {
    renderDialog();

    flush();

    expect(trigger()).toHaveAttribute("data-slot", "dialog-trigger");
    flush();
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("content 是 role=dialog", () => {
    renderDialog({ defaultOpen: true });

    flush();

    expect(content()).toHaveAttribute("role", "dialog");
  });
});

describe("Dialog - 关闭途径", () => {
  it("DialogClose 用户 onClick preventDefault 时取消关闭", async () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogClose onClick={(event: MouseEvent) => event.preventDefault()}>
            取消
          </DialogClose>
        </DialogContent>
      </Dialog>
    ));
    const user = userEvent.setup();

    await user.click(document.querySelector('[data-slot="dialog-close"]')!);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("点击 DialogClose 关闭", async () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogClose>取消</DialogClose>
        </DialogContent>
      </Dialog>
    ));
    const user = userEvent.setup();

    await user.click(document.querySelector('[data-slot="dialog-close"]')!);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("默认展示内置关闭按钮", () => {
    renderDialog({ defaultOpen: true });

    flush();

    expect(
      document.querySelector('[data-slot="dialog-close"]'),
    ).toBeInTheDocument();
  });

  it("showCloseButton 显式 undefined 仍按默认 true 渲染关闭按钮", () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent showCloseButton={undefined}>正文</DialogContent>
      </Dialog>
    ));

    flush();

    expect(
      document.querySelector('[data-slot="dialog-close"]'),
    ).toBeInTheDocument();
  });

  it("showCloseButton=false 时不渲染关闭按钮", () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent showCloseButton={false}>正文</DialogContent>
      </Dialog>
    ));

    flush();

    expect(document.querySelector('[data-slot="dialog-close"]')).toBeNull();
  });

  it("点击 overlay 关闭（dismissOnOverlayClick 默认 true）", () => {
    const onOpenChange = vi.fn();
    renderDialog({ defaultOpen: true, onOpenChange });

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("手动组合 DialogOverlay 时只保留一个遮罩", async () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogOverlay />
        <DialogContent>内容</DialogContent>
      </Dialog>
    ));
    flush();
    await new Promise((resolve) => setTimeout(resolve, 0));
    flush();

    const overlays = document.querySelectorAll('[data-slot="dialog-overlay"]');
    expect(overlays).toHaveLength(1);
    expect(overlays[0]).not.toHaveAttribute("data-dialog-overlay-internal");
  });

  it("多个 Dialog 同时打开时手动遮罩只影响所属实例", () => {
    const onFirstChange = vi.fn();
    const onSecondChange = vi.fn();
    render(() => (
      <>
        <Dialog defaultOpen onOpenChange={onFirstChange}>
          <DialogOverlay />
          <DialogContent>第一个</DialogContent>
        </Dialog>
        <Dialog defaultOpen onOpenChange={onSecondChange}>
          <DialogContent>第二个</DialogContent>
        </Dialog>
      </>
    ));

    flush();

    const overlays = document.querySelectorAll('[data-slot="dialog-overlay"]');
    expect(overlays).toHaveLength(2);
    expect(overlays[0]).not.toHaveAttribute("data-dialog-overlay-internal");
    expect(overlays[1]).toHaveAttribute("data-dialog-overlay-internal");

    fireEvent.click(overlays[0] as HTMLElement);
    flush();

    expect(onFirstChange).toHaveBeenCalledWith(false, expect.anything());
    expect(onSecondChange).not.toHaveBeenCalled();
  });

  it("overlay 用户 onClick preventDefault 时取消关闭", () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogOverlay
          onClick={(event: MouseEvent) => event.preventDefault()}
        />
      </Dialog>
    ));

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("overlay 用户 onClick 支持 bound handler 数组", () => {
    const handler = vi.fn();
    const onOpenChange = vi.fn();
    render(() => (
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogOverlay onClick={[handler, { id: 3 }] as never} />
      </Dialog>
    ));

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    flush();

    expect(handler).toHaveBeenCalledWith({ id: 3 }, expect.any(MouseEvent));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("dismissOnOverlayClick 显式 undefined 仍按默认 true 关闭", () => {
    const onOpenChange = vi.fn();
    renderDialog({
      defaultOpen: true,
      onOpenChange,
      contentProps: { dismissOnOverlayClick: undefined },
    });

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("dismissOnOverlayClick=false 时点击 overlay 不关闭", () => {
    const onOpenChange = vi.fn();
    renderDialog({
      defaultOpen: true,
      onOpenChange,
      contentProps: { dismissOnOverlayClick: false },
    });

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("overlayClass 被应用到 overlay", () => {
    renderDialog({
      defaultOpen: true,
      contentProps: { overlayClass: "my-overlay" },
    });

    flush();

    expect(document.querySelector('[data-slot="dialog-overlay"]')).toHaveClass(
      "my-overlay",
    );
  });
});

describe("Dialog - ChangeEventDetails", () => {
  it("onOpenChange 的 details 带 reason 与 event", () => {
    const onOpenChange = vi.fn();
    renderDialog({ onOpenChange });

    fireEvent.click(trigger());
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({
        reason: "overlay-press",
        event: expect.any(MouseEvent),
      }),
    );
  });

  it("cancel() 阻止关闭，内容保持打开", () => {
    const onOpenChange = vi.fn(
      (open: boolean, details: { cancel: () => void }) => {
        if (!open) details.cancel();
      },
    );
    renderDialog({ defaultOpen: true, onOpenChange });

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "overlay-press" }),
    );
    flush();
    expect(content()).toHaveAttribute("data-open", "true");
  });
});

describe("Dialog - 受控模式", () => {
  it("受控 open=false 时点击 trigger 只回调，UI 不变", async () => {
    const onOpenChange = vi.fn();
    renderDialog({ open: false, onOpenChange });
    const user = userEvent.setup();

    await user.click(trigger());

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(content()).toBeNull();
  });

  it("受控 open=true 时点击 overlay 只回调，UI 不变", () => {
    const onOpenChange = vi.fn();
    renderDialog({ open: true, onOpenChange });

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    flush();
    expect(content()).toBeInTheDocument();
  });

  it("外部回写受控值后 UI 跟随", async () => {
    const [open, setOpen] = createSignal(false);
    render(() => (
      <Dialog open={open()} onOpenChange={setOpen}>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent>正文</DialogContent>
      </Dialog>
    ));

    flush();

    expect(content()).toBeNull();

    setOpen(true);
    await Promise.resolve();

    flush();

    expect(content()).toBeInTheDocument();
  });
});

describe("Dialog - 结构子组件", () => {
  it("DialogContent 的条件 children 会随信号更新（回归：不能缓存首次结果）", () => {
    const [showA, setShowA] = createSignal(true);
    render(() => (
      <Dialog defaultOpen>
        <DialogContent>{showA() ? <p>内容 A</p> : <p>内容 B</p>}</DialogContent>
      </Dialog>
    ));

    flush();
    expect(content()).toHaveTextContent("内容 A");

    setShowA(false);
    flush();
    expect(content()).toHaveTextContent("内容 B");

    setShowA(true);
    flush();
    expect(content()).toHaveTextContent("内容 A");
  });

  it("Header / Title / Description / Footer 都渲染", () => {
    renderDialog({ defaultOpen: true });

    flush();

    expect(
      document.querySelector('[data-slot="dialog-header"]'),
    ).toBeInTheDocument();
    flush();
    expect(
      document.querySelector('[data-slot="dialog-footer"]'),
    ).toBeInTheDocument();
    flush();
    expect(
      document.querySelector('[data-slot="dialog-title"]'),
    ).toBeInTheDocument();
    flush();
    expect(
      document.querySelector('[data-slot="dialog-description"]'),
    ).toBeInTheDocument();
  });

  it("条件卸载 Title/Description 后清空对应 aria 关联", async () => {
    const [showTitle, setShowTitle] = createSignal(true);
    const [showDescription, setShowDescription] = createSignal(true);
    render(() => (
      <Dialog defaultOpen>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent>
          <Show when={showTitle()}>
            <DialogTitle>标题</DialogTitle>
          </Show>
          <Show when={showDescription()}>
            <DialogDescription>描述</DialogDescription>
          </Show>
        </DialogContent>
      </Dialog>
    ));
    const surface = content()!;

    flush();
    await Promise.resolve();
    flush();

    expect(surface).toHaveAttribute("aria-labelledby");
    flush();
    expect(surface).toHaveAttribute("aria-describedby");

    setShowTitle(false);
    setShowDescription(false);

    flush();
    await Promise.resolve();
    flush();

    expect(surface).not.toHaveAttribute("aria-labelledby");
    flush();
    expect(surface).not.toHaveAttribute("aria-describedby");
  });

  it("aria-labelledby / aria-describedby 关联到 Title / Description", async () => {
    renderDialog({ defaultOpen: true });

    const surface = content()!;
    flush();
    await Promise.resolve();
    const title = document.querySelector('[data-slot="dialog-title"]')!;
    const description = document.querySelector(
      '[data-slot="dialog-description"]',
    )!;

    flush();

    expect(surface.getAttribute("aria-labelledby")).toBe(title.id);
    flush();
    expect(surface.getAttribute("aria-describedby")).toBe(description.id);
  });

  it("用户 id 不会覆盖 Title 的内部 id，aria-labelledby 仍指向实际节点", () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle id="custom-title">标题</DialogTitle>
        </DialogContent>
      </Dialog>
    ));

    const surface = content()!;
    flush();
    const title = document.querySelector('[data-slot="dialog-title"]')!;

    flush();

    expect(title.id).not.toBe("custom-title");
    expect(surface.getAttribute("aria-labelledby")).toBe(title.id);
    expect(
      document.getElementById(surface.getAttribute("aria-labelledby")!),
    ).toBe(title);
  });

  it("自定义 class 被合并到 content", () => {
    renderDialog({
      defaultOpen: true,
      contentProps: { class: "my-dialog" },
    });

    flush();

    expect(content()).toHaveClass("my-dialog");
  });

  it("root 渲染 data-slot=dialog 的容器", () => {
    renderDialog();

    flush();

    expect(document.querySelector('[data-slot="dialog"]')).toBeInTheDocument();
  });

  it("overlay 是 aria-hidden 的 presentation", () => {
    renderDialog({ defaultOpen: true });

    const overlay = document.querySelector('[data-slot="dialog-overlay"]')!;
    flush();
    expect(overlay).toHaveAttribute("role", "presentation");
    flush();
    expect(overlay).toHaveAttribute("aria-hidden", "true");
  });
});

/**
 * 无障碍契约（回归）。
 *
 * 此前浮层既没有 `aria-modal`、也没有 `tabindex`，打开时焦点仍留在触发按钮上
 * （实测 `document.activeElement` 是 BODY），键盘/读屏用户拿不到"对话框已打开"
 * 的上下文；Escape 也完全没有处理。Drawer 早就做对了这三件事，这里与它对齐。
 */
describe("dialog 集成 - 无障碍", () => {
  it("浮层标记 aria-modal=true 且可编程聚焦", () => {
    renderDialog({ defaultOpen: true });

    flush();

    expect(content()).toHaveAttribute("aria-modal", "true");
    flush();
    expect(content()).toHaveAttribute("tabindex", "-1");
  });

  it("内容已自行聚焦时打开不抢焦点", async () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogContent>
          <input data-testid="inner-input" />
        </DialogContent>
      </Dialog>
    ));
    flush();
    const input = document.querySelector<HTMLInputElement>(
      '[data-testid="inner-input"]',
    )!;
    input.focus();

    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    flush();

    expect(document.activeElement).toBe(input);
  });

  it("DialogClose 的图标分支合并调用方 class 与 aria-label", () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogClose class="custom-close" aria-label="自定义关闭" />
      </Dialog>
    ));
    flush();

    const close = document.querySelector<HTMLElement>(
      '[data-slot="dialog-close"]',
    )!;

    expect(close).toHaveClass("custom-close");
    expect(close).toHaveAttribute("aria-label", "自定义关闭");
  });

  it("打开时把焦点移进浮层", async () => {
    renderDialog({ defaultOpen: true });
    // 聚焦走 requestAnimationFrame（等 Portal 挂载完成）
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

    flush();

    expect(document.activeElement).toBe(
      document.querySelector("[data-dialog-surface]"),
    );
  });

  it("Escape 关闭对话框", () => {
    const onOpenChange = vi.fn();
    renderDialog({ defaultOpen: true, onOpenChange });

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("dismissOnEscape=false 时 Escape 不关闭", () => {
    const onOpenChange = vi.fn();
    renderDialog({ defaultOpen: true, dismissOnEscape: false, onOpenChange });

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("Escape 之外的按键不关闭", () => {
    const onOpenChange = vi.fn();
    renderDialog({ defaultOpen: true, onOpenChange });

    fireEvent.keyDown(document, { key: "a" });

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("dialog 集成 - 焦点陷阱与恢复", () => {
  function renderFocusDialog() {
    return render(() => (
      <Dialog defaultOpen>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <button type="button">第一个</button>
          <button type="button">第二个</button>
        </DialogContent>
      </Dialog>
    ));
  }

  function buttons(): HTMLButtonElement[] {
    return [
      ...document.querySelectorAll<HTMLButtonElement>(
        '[data-slot="dialog-content"] button',
      ),
    ];
  }

  async function nextFrame() {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  }

  it("关闭后把焦点还给打开前的元素", async () => {
    renderDialog({ defaultOpen: false });
    const triggerEl = trigger();
    triggerEl.focus();

    fireEvent.click(triggerEl);
    await nextFrame();
    flush();
    expect(document.activeElement).toBe(content());

    fireEvent.click(document.querySelector('[data-slot="dialog-close"]')!);

    flush();
    // 退场动画期间 surface 仍在，焦点不能提前归还
    expect(document.activeElement).toBe(content());

    fireEvent.animationEnd(content()!);
    flush();

    expect(document.activeElement).toBe(triggerEl);
  });

  it("打开前的元素已从 DOM 移除时不恢复焦点", async () => {
    renderDialog({ defaultOpen: false });
    const triggerEl = trigger();
    triggerEl.focus();

    fireEvent.click(triggerEl);
    await nextFrame();
    triggerEl.remove();
    fireEvent.click(document.querySelector('[data-slot="dialog-close"]')!);

    flush();
    fireEvent.animationEnd(content()!);
    flush();

    expect(document.activeElement).not.toBe(triggerEl);
  });

  it("Tab 从最后一个可聚焦元素循环到第一个", async () => {
    renderFocusDialog();
    await nextFrame();
    const [first, last] = buttons();

    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });

    flush();

    expect(document.activeElement).toBe(first);
  });

  it("Shift+Tab 从第一个可聚焦元素循环到最后一个", async () => {
    renderFocusDialog();
    await nextFrame();
    const [first, last] = buttons();

    first.focus();
    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });

    flush();

    expect(document.activeElement).toBe(last);
  });

  it("焦点在 surface 上时 Tab/Shift+Tab 分别进入首尾元素", async () => {
    renderFocusDialog();
    await nextFrame();
    const surface = document.querySelector<HTMLElement>(
      "[data-dialog-surface]",
    )!;
    const [first, last] = buttons();

    surface.focus();
    fireEvent.keyDown(surface, { key: "Tab" });
    flush();
    expect(document.activeElement).toBe(first);

    surface.focus();
    fireEvent.keyDown(surface, { key: "Tab", shiftKey: true });
    flush();
    expect(document.activeElement).toBe(last);
  });

  it("首尾之间的 Tab / Shift+Tab 不拦截", async () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <button type="button">一</button>
          <button type="button">二</button>
          <button type="button">三</button>
        </DialogContent>
      </Dialog>
    ));
    await nextFrame();
    const middle = buttons()[1];

    middle.focus();
    fireEvent.keyDown(middle, { key: "Tab" });
    flush();
    expect(document.activeElement).toBe(middle);

    fireEvent.keyDown(middle, { key: "Tab", shiftKey: true });
    flush();
    expect(document.activeElement).toBe(middle);
  });

  it("没有可聚焦元素时 Tab 停留在 surface", async () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <p>没有按钮</p>
          <button type="button" hidden>
            隐藏
          </button>
          <button type="button" tabindex="-1" aria-hidden="true">
            辅助技术隐藏
          </button>
        </DialogContent>
      </Dialog>
    ));
    await nextFrame();
    const surface = document.querySelector("[data-dialog-surface]")!;

    fireEvent.keyDown(surface, { key: "Tab" });

    flush();

    expect(document.activeElement).toBe(surface);
  });

  it("焦点在浮层外时 Tab 会拉回第一个元素", async () => {
    render(() => (
      <div>
        <button type="button" data-testid="outside">
          外部
        </button>
        <Dialog defaultOpen>
          <DialogTrigger>打开</DialogTrigger>
          <DialogContent showCloseButton={false}>
            <button type="button">第一个</button>
            <button type="button">第二个</button>
          </DialogContent>
        </Dialog>
      </div>
    ));
    await nextFrame();
    const outside = document.querySelector(
      '[data-testid="outside"]',
    ) as HTMLElement;
    const surface = document.querySelector("[data-dialog-surface]")!;
    const [first] = buttons();

    outside.focus();
    fireEvent.keyDown(surface, { key: "Tab" });
    flush();
    expect(document.activeElement).toBe(first);

    outside.focus();
    fireEvent.keyDown(surface, { key: "Tab", shiftKey: true });
    flush();
    expect(document.activeElement).toBe(buttons()[1]);
  });

  it("非 Tab 键不接管焦点", async () => {
    renderFocusDialog();
    await nextFrame();
    const [first] = buttons();
    const surface = document.querySelector("[data-dialog-surface]")!;

    first.focus();
    fireEvent.keyDown(surface, { key: "a" });

    flush();

    expect(document.activeElement).toBe(first);
  });

  it("打开时 activeElement 为空也能安全关闭", async () => {
    Object.defineProperty(document, "activeElement", {
      configurable: true,
      get: () => null,
    });

    try {
      render(() => (
        <Dialog defaultOpen>
          <DialogTrigger>打开</DialogTrigger>
          <DialogContent showCloseButton={false}>内容</DialogContent>
        </Dialog>
      ));
      await nextFrame();

      fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    } finally {
      Reflect.deleteProperty(document, "activeElement");
    }
  });

  it("用户 onKeyDown preventDefault 时不再执行 Tab 循环", async () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogTrigger>打开</DialogTrigger>
        <DialogContent
          showCloseButton={false}
          onKeyDown={(event) => event.preventDefault()}
        >
          <button type="button">第一个</button>
          <button type="button">第二个</button>
        </DialogContent>
      </Dialog>
    ));
    await nextFrame();
    const last = buttons()[1];

    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });

    flush();

    expect(document.activeElement).toBe(last);
  });
});

describe("dialog 集成 - 上下文错误与动画守卫", () => {
  it("useDialogContext 脱离 Dialog 时抛中文错误", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const Probe = () => {
      useDialogContext();
      return null;
    };

    flush();

    expect(() => render(() => <Probe />)).toThrow(
      "<Dialog> 必须渲染在 <Dialog> 内部",
    );

    error.mockRestore();
  });

  it("useDialogContentContext 脱离 DialogContent 时抛中文错误", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const Probe = () => {
      useDialogContentContext();
      return null;
    };

    flush();

    expect(() => render(() => <Probe />)).toThrow(
      "<DialogContent> 必须渲染在 <DialogContent> 内部",
    );

    error.mockRestore();
  });

  it("仍处于打开状态时 animationend 不卸载浮层", () => {
    renderDialog({ defaultOpen: true });
    const surface = content()!;
    const overlay = document.querySelector(
      '[data-slot="dialog-overlay"]',
    ) as HTMLElement;

    // open() 为 true 时 onAnimationEnd 应直接返回，不 setShow(false)
    fireEvent.animationEnd(overlay);

    flush();

    expect(content()).toBe(surface);
    flush();
    expect(surface).toHaveAttribute("data-open", "true");
  });
});

describe("dialog 集成 - Trigger 守卫", () => {
  it("已打开时点击触发器不再重复回调", () => {
    const onOpenChange = vi.fn();
    renderDialog({ defaultOpen: true, onOpenChange });

    fireEvent.click(trigger());

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("禁用时点击触发器不打开", () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Dialog onOpenChange={onOpenChange}>
        <DialogTrigger disabled>打开</DialogTrigger>
        <DialogContent>内容</DialogContent>
      </Dialog>
    ));

    fireEvent.click(trigger());

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("dialog 集成 - Overlay 不负责退场卸载", () => {
  it("关闭后 overlay 的 animationend 不会抢在 surface 之前卸载", () => {
    renderDialog({ defaultOpen: true });
    const surface = content()!;

    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    const overlay = document.querySelector(
      '[data-slot="dialog-overlay"]',
    ) as HTMLElement;
    fireEvent.animationEnd(overlay);

    // overlay 动画更短；它不能替 surface 决定卸载时机
    flush();
    expect(content()).toBe(surface);
    fireEvent.animationEnd(surface);
    flush();
    expect(content()).toBeNull();
  });
});

describe("dialog 集成 - DialogSurface 的 role", () => {
  it("未指定 role 时回退为 dialog", () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogSurface>正文</DialogSurface>
      </Dialog>
    ));

    flush();

    expect(document.querySelector("[data-dialog-surface]")).toHaveAttribute(
      "role",
      "dialog",
    );
  });

  it("显式传入 role 时原样使用", () => {
    render(() => (
      <Dialog defaultOpen>
        <DialogSurface role="alertdialog">正文</DialogSurface>
      </Dialog>
    ));

    flush();

    expect(document.querySelector("[data-dialog-surface]")).toHaveAttribute(
      "role",
      "alertdialog",
    );
  });
});

describe("dialog 集成 - Trigger 多态与 ARIA", () => {
  it("aria-expanded 跟随开关状态", async () => {
    renderDialog();
    const user = userEvent.setup();

    flush();

    expect(trigger()).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger());

    flush();

    expect(trigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("component 换成 a 后仍打开，且用户自己的 onClick 不被覆盖", async () => {
    const onClick = vi.fn();
    render(() => (
      <Dialog>
        <DialogTrigger component="a" onClick={onClick}>
          打开
        </DialogTrigger>
        <DialogContent>正文</DialogContent>
      </Dialog>
    ));
    const user = userEvent.setup();

    flush();

    expect(trigger().tagName).toBe("A");

    await user.click(trigger());

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(content()).toBeInTheDocument();
  });
});

describe("DialogSurface - onAnimationEnd 组合", () => {
  it("用户 onAnimationEnd 先执行，preventDefault 可阻止内部卸载", () => {
    const onAnimationEnd = vi.fn((event: Event) => event.preventDefault());
    renderDialog({
      defaultOpen: true,
      contentProps: { onAnimationEnd },
    });

    flush();
    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    flush();

    const el = content()!;
    const event = new Event("animationend", {
      bubbles: true,
      cancelable: true,
    });
    fireEvent(el, event);
    flush();

    expect(onAnimationEnd).toHaveBeenCalledTimes(1);
    expect(content()).not.toBeNull();
  });
});

/**
 * 模态背景 inert：
 * - 打开时把 body 下除浮层宿主/Toaster 之外的直接子节点设为 inert；
 * - 关闭后要等退场动画结束（surface 真正卸载）才恢复，不能一置 open=false 就恢复；
 * - 嵌套 Dialog 共享引用计数，内层关闭不提前解除外层。
 */
describe("dialog 集成 - 模态背景 inert", () => {
  function renderWithBackground() {
    return render(() => (
      <div data-testid="app-host">
        <button type="button" data-testid="background-button">
          背景按钮
        </button>
        <Dialog>
          <DialogTrigger>打开</DialogTrigger>
          <DialogContent showCloseButton={false}>
            <button type="button">浮层按钮</button>
          </DialogContent>
        </Dialog>
      </div>
    ));
  }

  function appHost(): HTMLElement {
    return document.querySelector<HTMLElement>('[data-testid="app-host"]')!;
  }

  function hostContainer(): HTMLElement {
    // Testing Library 把渲染结果放进 body 的直接子节点容器里，inert 落在该容器上。
    return appHost().parentElement as HTMLElement;
  }

  it("打开时背景宿主设为 inert，关闭动画结束后解除 inert 并还焦", async () => {
    renderWithBackground();
    const host = hostContainer();
    const triggerEl = trigger();

    expect(host).not.toHaveAttribute("inert");

    triggerEl.focus();
    fireEvent.click(triggerEl);
    flush();
    // 等 DialogSurface 的 rAF 把焦点移入浮层。
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    flush();

    expect(content()).toBeInTheDocument();
    expect(host).toHaveAttribute("inert");
    // 浮层自己的 Portal 宿主不能被 inert，否则对话框内的控件也无法交互。
    expect(
      document.querySelector('[data-slot="dialog-portal"]'),
    ).not.toHaveAttribute("inert");

    // 关闭进入退场动画：surface 仍在 DOM，背景必须保持 inert。
    fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    flush();
    expect(content()).toBeInTheDocument();
    expect(host).toHaveAttribute("inert");

    // 还焦必须发生在解除 inert 之后：focus 监听器里读到背景已不 inert。
    let inertWhenFocused: boolean | undefined;
    triggerEl.addEventListener("focus", () => {
      inertWhenFocused = host.hasAttribute("inert");
    });

    fireEvent.animationEnd(content()!);
    flush();

    expect(content()).toBeNull();
    expect(host).not.toHaveAttribute("inert");
    expect(inertWhenFocused).toBe(false);
    expect(document.activeElement).toBe(triggerEl);
  });

  it("嵌套 Dialog 共享引用计数：内层关闭不解除外层背景 inert", () => {
    render(() => (
      <div data-testid="app-host">
        <Dialog defaultOpen>
          <DialogTrigger>打开外层</DialogTrigger>
          <DialogContent showCloseButton={false}>
            <DialogTitle>外层</DialogTitle>
            <button type="button">外层按钮</button>
            <Dialog defaultOpen>
              <DialogTrigger>打开内层</DialogTrigger>
              <DialogContent showCloseButton={false}>
                <DialogTitle>内层</DialogTitle>
                <button type="button">内层按钮</button>
              </DialogContent>
            </Dialog>
          </DialogContent>
        </Dialog>
      </div>
    ));
    flush();

    const host = hostContainer();
    const outerContent = [
      ...document.querySelectorAll<HTMLElement>('[data-slot="dialog-content"]'),
    ].find((element) => element.textContent?.includes("外层按钮"))!;
    const innerContent = [
      ...document.querySelectorAll<HTMLElement>('[data-slot="dialog-content"]'),
    ].find((element) => element.textContent?.includes("内层按钮"))!;
    const portals = [
      ...document.querySelectorAll<HTMLElement>('[data-slot="dialog-portal"]'),
    ];

    expect(outerContent).toBeInTheDocument();
    expect(innerContent).toBeInTheDocument();
    expect(host).toHaveAttribute("inert");
    expect(portals).toHaveLength(2);
    for (const portal of portals) {
      expect(portal).not.toHaveAttribute("inert");
    }

    // 第一次 Escape 只关闭栈顶的内层 Dialog。
    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    fireEvent.animationEnd(innerContent);
    flush();

    expect(innerContent).not.toBeInTheDocument();
    expect(outerContent).toBeInTheDocument();
    // 外层仍打开：背景必须继续 inert。
    expect(host).toHaveAttribute("inert");

    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    fireEvent.animationEnd(outerContent);
    flush();

    expect(outerContent).not.toBeInTheDocument();
    expect(host).not.toHaveAttribute("inert");
  });
});
