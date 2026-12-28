import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Drawer } from "~/components/drawer/Drawer/Drawer";
import type { DrawerProps } from "~/components/drawer/Drawer/Drawer.types";
import { DrawerClose } from "~/components/drawer/DrawerClose/DrawerClose";
import { DrawerContent } from "~/components/drawer/DrawerContent/DrawerContent";
import { DrawerDescription } from "~/components/drawer/DrawerDescription/DrawerDescription";
import { DrawerFooter } from "~/components/drawer/DrawerFooter/DrawerFooter";
import { DrawerHeader } from "~/components/drawer/DrawerHeader/DrawerHeader";
import { DrawerTitle } from "~/components/drawer/DrawerTitle/DrawerTitle";
import { DrawerTrigger } from "~/components/drawer/DrawerTrigger/DrawerTrigger";
import { nextFrame } from "~tests/components/drawer/test-utils";
import type { JSX } from "@solidjs/web";

/**
 * Drawer 整机集成：真实组件树（Trigger + Content + Overlay + 各结构部件）。
 *
 * jsdom 不触发 CSS transition，因此「退场动画结束后卸载」需要手动派发 transitionend；
 * 入场靠 requestAnimationFrame（真实实现，等一帧即可）。
 */
function Composed(props: { content?: JSX.Element; drawer?: DrawerProps } = {}) {
  return (
    <Drawer
      open={props.drawer?.open}
      defaultOpen={props.drawer?.defaultOpen}
      onOpenChange={props.drawer?.onOpenChange}
      modal={props.drawer?.modal}
      swipeDirection={props.drawer?.swipeDirection}
      showSwipeHandle={props.drawer?.showSwipeHandle}
      disablePointerDismissal={props.drawer?.disablePointerDismissal}
    >
      <DrawerTrigger>打开</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>抽屉标题</DrawerTitle>
          <DrawerDescription>抽屉说明</DrawerDescription>
        </DrawerHeader>
        <p>正文</p>
        {props.content}
        <DrawerFooter>
          <DrawerClose>关闭</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

function trigger(): HTMLElement {
  return document.querySelector('[data-slot="drawer-trigger"]') as HTMLElement;
}

function popup(): HTMLElement | null {
  return document.querySelector('[data-slot="drawer-popup"]');
}

function overlay(): HTMLElement | null {
  return document.querySelector('[data-slot="drawer-overlay"]');
}

function popupEl(): HTMLElement {
  return popup() as HTMLElement;
}

/** 打开并等入场帧落地 */
async function openWithClick(): Promise<void> {
  fireEvent.click(trigger());
  await nextFrame();
}

describe("drawer 集成 - 打开与关闭流程", () => {
  it("初始关闭：只渲染 trigger，状态属性为 closed", () => {
    render(() => <Composed />);

    flush();

    expect(popup()).toBeNull();
    flush();
    expect(overlay()).toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
    flush();
    expect(trigger()).not.toHaveAttribute("aria-controls");
  });

  it("点击 trigger 打开：渲染遮罩与 dialog，并回调 trigger-press", async () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ onOpenChange }} />);

    fireEvent.click(trigger());

    flush();

    expect(popup()).not.toBeNull();
    flush();
    expect(overlay()).not.toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    flush();
    expect(trigger()).toHaveAttribute("data-state", "open");
    flush();
    expect(popupEl()).toHaveAttribute("data-state", "open");
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
  });

  it("trigger 的 aria-controls 与面板 id 成对关联", async () => {
    render(() => <Composed />);

    fireEvent.click(trigger());

    flush();

    expect(trigger()).toHaveAttribute("aria-controls", popupEl().id);
  });

  it("面板是 role=dialog 且 aria-labelledby/describedby 指向标题与说明", async () => {
    render(() => <Composed />);

    fireEvent.click(trigger());

    const title = document.querySelector('[data-slot="drawer-title"]');
    const description = document.querySelector(
      '[data-slot="drawer-description"]',
    );
    flush();
    expect(popupEl()).toHaveAttribute("role", "dialog");
    flush();
    expect(popupEl()).toHaveAttribute("aria-modal", "true");
    flush();
    expect(popupEl()).toHaveAttribute("aria-labelledby", title?.id);
    flush();
    expect(popupEl()).toHaveAttribute("aria-describedby", description?.id);
    flush();
    expect(popupEl()).toHaveAttribute("tabindex", "-1");
  });

  it("用户 onKeyDown preventDefault 时不再执行内部 Tab 循环", async () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => event.preventDefault());
    render(() => (
      <Drawer defaultOpen modal>
        <DrawerContent onKeyDown={onKeyDown}>
          <button type="button" data-testid="first">
            第一个
          </button>
          <button type="button" data-testid="last">
            第二个
          </button>
        </DrawerContent>
      </Drawer>
    ));
    await nextFrame();
    flush();

    const last = document.querySelector<HTMLElement>('[data-testid="last"]')!;
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(last);
  });

  it("modal 抽屉 Tab 在面板内首尾循环", async () => {
    render(() => (
      <Drawer defaultOpen modal>
        <DrawerContent>
          <button type="button" data-testid="first">
            第一个
          </button>
          <button type="button" data-testid="last">
            第二个
          </button>
        </DrawerContent>
      </Drawer>
    ));
    await nextFrame();
    flush();

    const first = document.querySelector<HTMLElement>('[data-testid="first"]')!;
    const last = document.querySelector<HTMLElement>('[data-testid="last"]')!;
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("打开后焦点落在面板上", async () => {
    render(() => <Composed />);

    await openWithClick();

    flush();

    expect(document.activeElement).toBe(popupEl());
  });

  it("DrawerClose 关闭抽屉，reason=close-press", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ defaultOpen: true, onOpenChange }} />);

    fireEvent.click(
      document.querySelector('[data-slot="drawer-close"]') as HTMLElement,
    );

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "close-press" }),
    );
    flush();
    expect(popupEl()).toHaveAttribute("data-state", "closed");
    flush();
    expect(trigger()).toHaveAttribute("data-state", "closed");
    // 仍保留挂载，等待退场动画
    flush();
    expect(popup()).not.toBeNull();
  });

  it("触发器已移除时把焦点还给打开前的元素", async () => {
    const [open, setOpen] = createSignal(false);
    render(() => (
      <>
        <button type="button" data-testid="outside">
          外部按钮
        </button>
        <Drawer open={open()}>
          <DrawerContent>
            <p>正文</p>
          </DrawerContent>
        </Drawer>
      </>
    ));
    const outside = document.querySelector<HTMLElement>(
      '[data-testid="outside"]',
    )!;
    outside.focus();
    setOpen(true);
    await nextFrame();
    flush();
    (document.activeElement as HTMLElement).blur();
    trigger()?.remove();
    setOpen(false);
    flush();

    expect(document.activeElement).toBe(outside);
  });

  it("触发器与打开前元素都已移除时焦点留在 body", async () => {
    const [open, setOpen] = createSignal(false);
    render(() => (
      <>
        <button type="button" data-testid="outside">
          外部按钮
        </button>
        <Drawer open={open()}>
          <DrawerContent>
            <p>正文</p>
          </DrawerContent>
        </Drawer>
      </>
    ));
    const outside = document.querySelector<HTMLElement>(
      '[data-testid="outside"]',
    )!;
    outside.focus();
    setOpen(true);
    await nextFrame();
    flush();
    (document.activeElement as HTMLElement).blur();
    trigger()?.remove();
    outside.remove();
    setOpen(false);
    flush();

    expect(document.activeElement).toBe(document.body);
  });

  it("退场 transitionend 后卸载面板并把焦点还给 trigger", () => {
    render(() => <Composed drawer={{ defaultOpen: true }} />);
    const opened = popupEl();

    fireEvent.click(
      document.querySelector('[data-slot="drawer-close"]') as HTMLElement,
    );
    flush();
    const focus = vi.spyOn(trigger(), "focus");
    fireEvent.transitionEnd(opened);

    flush();

    expect(popup()).toBeNull();
    flush();
    expect(overlay()).toBeNull();
    flush();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("关闭时保持滚动锁定，退场 transition 结束后才释放", () => {
    render(() => <Composed drawer={{ defaultOpen: true }} />);

    flush();
    expect(document.body.style.overflowY).toBe("hidden");

    fireEvent.click(
      document.querySelector('[data-slot="drawer-close"]') as HTMLElement,
    );
    flush();

    // 退场过程中不能提前解锁，否则正文滚动条会在面板滑出时出现（闪一下）
    expect(document.body.style.overflowY).toBe("hidden");

    fireEvent.transitionEnd(popupEl());
    flush();

    expect(document.body.style.overflowY).toBe("");
  });

  it("退场 transition 不触发时，300ms 兜底卸载并释放滚动锁定", () => {
    vi.useFakeTimers();
    render(() => <Composed drawer={{ defaultOpen: true }} />);

    flush();
    expect(document.body.style.overflowY).toBe("hidden");

    fireEvent.click(
      document.querySelector('[data-slot="drawer-close"]') as HTMLElement,
    );
    flush();

    const mounted = popupEl();
    expect(mounted).not.toBeNull();
    expect(document.body.style.overflowY).toBe("hidden");

    vi.advanceTimersByTime(600);
    flush();

    expect(popup()).toBeNull();
    expect(document.body.style.overflowY).toBe("");
    vi.useRealTimers();
  });

  it("Esc 关闭抽屉，reason=escape-key", async () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ defaultOpen: true, onOpenChange }} />);

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
    flush();
    expect(popupEl()).toHaveAttribute("data-state", "closed");
  });

  it("点击遮罩关闭，reason=outside-press，且一次点击只回调一次", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ defaultOpen: true, onOpenChange }} />);

    // 真实浏览器一次点击 = pointerdown + click：两条路径曾经各关一次
    fireEvent.pointerDown(overlay()!);
    flush();
    fireEvent.click(overlay()!);

    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "outside-press" }),
    );
    flush();
    expect(popupEl()).toHaveAttribute("data-state", "closed");
  });

  it("modal=false 时不渲染遮罩、不输出 aria-modal", () => {
    render(() => <Composed drawer={{ defaultOpen: true, modal: false }} />);

    flush();

    expect(overlay()).toBeNull();
    flush();
    expect(popupEl()).not.toHaveAttribute("aria-modal");
  });

  it("modal=false 时不抢焦点，也不拦截 Tab", async () => {
    render(() => (
      <Drawer modal={false}>
        <DrawerTrigger>打开</DrawerTrigger>
        <DrawerContent>
          <button type="button" data-testid="inside">
            内部
          </button>
        </DrawerContent>
      </Drawer>
    ));
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    outside.focus();

    fireEvent.click(trigger());
    await nextFrame();
    flush();
    expect(document.activeElement).toBe(outside);

    const inside = document.querySelector<HTMLButtonElement>(
      '[data-testid="inside"]',
    )!;
    inside.focus();
    const tab = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    inside.dispatchEvent(tab);
    flush();

    expect(tab.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(inside);
  });

  it("disablePointerDismissal=true 时点击外部不关闭，Esc 仍可关闭", () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Composed
        drawer={{
          defaultOpen: true,
          disablePointerDismissal: true,
          onOpenChange,
        }}
      />
    ));

    fireEvent.pointerDown(document.body);

    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
    flush();
    expect(popupEl()).toHaveAttribute("data-state", "open");

    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
  });
});

describe("drawer 集成 - 受控模式", () => {
  it("受控 open=false 时点击 trigger 只回调，外部回写后才打开", async () => {
    const [open, setOpen] = createSignal(false);
    const onOpenChange = vi.fn();
    render(() => (
      <Drawer open={open()} onOpenChange={onOpenChange}>
        <DrawerTrigger>打开</DrawerTrigger>
        <DrawerContent>
          <p>正文</p>
        </DrawerContent>
      </Drawer>
    ));

    fireEvent.click(trigger());
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    flush();
    expect(popup()).toBeNull();

    setOpen(true);
    await Promise.resolve();
    await nextFrame();

    flush();

    expect(popup()).not.toBeNull();
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("受控 open=true 时 Esc 只回调，不回写内部状态", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ open: true, onOpenChange }} />);

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
    flush();
    expect(popupEl()).toHaveAttribute("data-state", "open");
  });
});

describe("drawer 集成 - 拖拽关闭", () => {
  it("沿关闭方向拖过阈值后抬手关闭，reason=swipe", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ defaultOpen: true, onOpenChange }} />);
    const panel = popupEl();

    fireEvent.pointerDown(panel, { button: 0, clientX: 0, clientY: 0 });

    flush();
    fireEvent.pointerMove(window, { clientY: 120 });
    flush();
    flush();
    expect(panel).toHaveAttribute("data-swiping", "");

    fireEvent.pointerUp(window, { clientY: 120 });

    flush();

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "swipe" }),
    );
    flush();
    expect(panel).not.toHaveAttribute("data-swiping");
  });

  it("位移不足阈值时回弹，保持打开", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ defaultOpen: true, onOpenChange }} />);
    const panel = popupEl();

    fireEvent.pointerDown(panel, { button: 0, clientY: 0 });

    flush();
    fireEvent.pointerMove(window, { clientY: 40 });
    flush();
    fireEvent.pointerUp(window, { clientY: 40 });
    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
    flush();
    expect(panel).toHaveAttribute("data-state", "open");
    flush();
    expect(panel).not.toHaveAttribute("data-swiping");
  });

  it("方向相反的拖拽不关闭", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ defaultOpen: true, onOpenChange }} />);
    const panel = popupEl();

    fireEvent.pointerDown(panel, { button: 0, clientY: 0 });

    flush();
    fireEvent.pointerMove(window, { clientY: -200 });
    flush();
    fireEvent.pointerUp(window, { clientY: -200 });
    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("pointercancel 取消手势：未过阈值时保持打开", () => {
    const onOpenChange = vi.fn();
    render(() => <Composed drawer={{ defaultOpen: true, onOpenChange }} />);
    const panel = popupEl();

    fireEvent.pointerDown(panel, { button: 0, clientY: 0 });

    flush();
    fireEvent.pointerMove(window, { clientY: 30 });
    flush();
    fireEvent.pointerCancel(window, { clientY: 30 });
    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
    flush();
    expect(panel).toHaveAttribute("data-state", "open");
  });

  it("swipeDirection=up 时向上拖过阈值即关闭", () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Composed
        drawer={{ defaultOpen: true, swipeDirection: "up", onOpenChange }}
      />
    ));
    const panel = popupEl();

    fireEvent.pointerDown(panel, { button: 0, clientY: 0 });

    flush();
    fireEvent.pointerMove(window, { clientY: -120 });
    flush();
    fireEvent.pointerUp(window, { clientY: -120 });
    flush();

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "swipe" }),
    );
    flush();
    expect(panel).toHaveAttribute("data-swipe-direction", "up");
  });

  it("从标有 data-drawer-no-swipe 的内容起手时不进入拖拽", () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Composed
        drawer={{ defaultOpen: true, onOpenChange }}
        content={<div data-drawer-no-swipe>不可拖拽</div>}
      />
    ));
    const panel = popupEl();
    const noSwipe = panel.querySelector("[data-drawer-no-swipe]")!;

    fireEvent.pointerDown(noSwipe, { button: 0, clientY: 0 });

    flush();
    fireEvent.pointerMove(window, { clientY: 200 });
    flush();
    fireEvent.pointerUp(window, { clientY: 200 });
    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("showSwipeHandle 渲染的把手始终可以起手拖拽", () => {
    const onOpenChange = vi.fn();
    render(() => (
      <Composed
        drawer={{ defaultOpen: true, showSwipeHandle: true, onOpenChange }}
      />
    ));
    const handle = document.querySelector(
      '[data-slot="drawer-swipe-handle"]',
    ) as HTMLElement;

    fireEvent.pointerDown(handle, { button: 0, clientY: 0 });

    flush();
    fireEvent.pointerMove(window, { clientY: 120 });
    flush();
    fireEvent.pointerUp(window, { clientY: 120 });
    flush();

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "swipe" }),
    );
  });
});

/**
 * 模态抽屉的背景 inert：锁由 Drawer 根组件在 open() && modal() 期间持有，
 * 关闭走 open=false 即释放（与 Drawer 退场过渡仍在挂载的 show 不同）。
 */
describe("drawer 集成 - 模态背景 inert", () => {
  function hostContainer(): HTMLElement {
    return trigger().parentElement as HTMLElement;
  }

  it("modal 打开时背景宿主 inert、面板宿主不被 inert，关闭 open=false 后立即释放（退场仍挂载）", () => {
    const [open, setOpen] = createSignal(true);
    render(() => (
      <div data-testid="app-host">
        <Drawer open={open()}>
          <DrawerTrigger>打开</DrawerTrigger>
          <DrawerContent>
            <p>正文</p>
          </DrawerContent>
        </Drawer>
      </div>
    ));
    flush();

    const host = document.querySelector<HTMLElement>(
      '[data-testid="app-host"]',
    )!.parentElement as HTMLElement;
    const panel = popupEl();
    const overlayEl = overlay();
    const viewport = document.querySelector<HTMLElement>(
      '[data-slot="drawer-viewport"]',
    )!;

    expect(panel).toBeInTheDocument();
    expect(host).toHaveAttribute("inert");
    // 遮罩是 body 的直接子节点，必须豁免 inert，否则真实浏览器里用户 onClick 收不到事件。
    expect(overlayEl).not.toBeNull();
    expect(overlayEl).not.toHaveAttribute("inert");
    expect(viewport).not.toHaveAttribute("inert");
    expect(panel).not.toHaveAttribute("inert");

    setOpen(false);
    flush();

    // 退场过渡期间面板仍挂载，但 inert 锁跟随 open，关闭起点即释放。
    expect(popup()).toBe(panel);
    expect(panel).toHaveAttribute("data-state", "closed");
    expect(host).not.toHaveAttribute("inert");

    fireEvent.transitionEnd(panel);
    flush();
    expect(popup()).toBeNull();
    expect(host).not.toHaveAttribute("inert");
  });

  it("modal=false 时打开抽屉不会给背景加 inert", () => {
    render(() => <Composed drawer={{ defaultOpen: true, modal: false }} />);
    flush();

    expect(popup()).not.toBeNull();
    expect(overlay()).toBeNull();
    expect(hostContainer()).not.toHaveAttribute("inert");
    expect(
      document.querySelector('[data-slot="drawer-viewport"]'),
    ).not.toHaveAttribute("inert");
  });

  it("Escape 关闭模态抽屉后，退场结束把焦点还给 trigger 时背景已解除 inert", async () => {
    render(() => <Composed drawer={{ defaultOpen: true }} />);
    flush();
    await nextFrame();
    flush();

    const host = hostContainer();
    const triggerEl = trigger();
    const panel = popupEl();
    expect(host).toHaveAttribute("inert");
    expect(document.activeElement).toBe(panel);

    let inertWhenFocused: boolean | undefined;
    triggerEl.addEventListener("focus", () => {
      inertWhenFocused = host.hasAttribute("inert");
    });

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    // open=false 立即释放 inert；面板仍保留挂载等待 transitionend。
    expect(host).not.toHaveAttribute("inert");
    expect(popup()).toBe(panel);

    fireEvent.transitionEnd(panel);
    flush();

    expect(popup()).toBeNull();
    expect(inertWhenFocused).toBe(false);
    expect(document.activeElement).toBe(triggerEl);
  });
});
