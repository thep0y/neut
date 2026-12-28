import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, Show, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResizableHandle } from "~/components/resizable/ResizableHandle";
import { ResizablePanel } from "~/components/resizable/ResizablePanel";
import { ResizablePanelGroup } from "~/components/resizable/ResizablePanelGroup";
import type { ResizablePanelHandle } from "~/components/resizable/resizable.types";

/**
 * jsdom 没有 Pointer Events 的 capture 系列 API，而 Handle 的拖拽依赖它们。
 * 这里补一份最小可控实现（TESTING.md §4.5：只补系统边界，且要能显式驱动分支）。
 */
const captured = new Set<number>();

/** rAF 排队执行：拖拽的 px→% 合并依赖「帧回调晚于 pointermove」这一时序 */
let frames: FrameRequestCallback[] = [];
let nextFrameId = 0;

function flushFrames() {
  const pending = frames;
  frames = [];
  for (const callback of pending) callback(0);
}

beforeEach(() => {
  frames = [];
  nextFrameId = 0;
  captured.clear();
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    frames.push(cb);
    return ++nextFrameId;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  Object.assign(Element.prototype, {
    setPointerCapture(id: number) {
      captured.add(id);
    },
    hasPointerCapture(id: number) {
      return captured.has(id);
    },
    releasePointerCapture(id: number) {
      captured.delete(id);
    },
  });
});

afterEach(() => {
  for (const key of [
    "setPointerCapture",
    "hasPointerCapture",
    "releasePointerCapture",
  ]) {
    Reflect.deleteProperty(Element.prototype, key);
  }
});

interface LayoutOptions {
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
  withHandle?: boolean;
  onDragging?: (dragging: boolean) => void;
  onLayoutChange?: (layout: Record<string, number>) => void;
  groupSizePx?: number;
}

/** 两面板 + 一分隔条的最小组合 */
function defined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Partial<T>;
}

function renderLayout(options: LayoutOptions = {}) {
  const result = render(() => (
    <ResizablePanelGroup
      {...defined({
        orientation: options.orientation,
        onLayoutChange: options.onLayoutChange,
      })}
    >
      <ResizablePanel id="a" defaultSize={50}>
        面板 A
      </ResizablePanel>
      <ResizableHandle
        {...defined({
          disabled: options.disabled,
          withHandle: options.withHandle,
          onDragging: options.onDragging,
        })}
        aria-label="调整"
      />
      <ResizablePanel id="b" defaultSize={50}>
        面板 B
      </ResizablePanel>
    </ResizablePanelGroup>
  ));

  const group = () =>
    result.container.querySelector(
      '[data-slot="resizable-panel-group"]',
    ) as HTMLElement;
  const handle = () =>
    result.container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;
  const panels = () =>
    Array.from(
      result.container.querySelectorAll('[data-slot="resizable-panel"]'),
    ) as HTMLElement[];

  // jsdom 没有布局：主轴尺寸显式给一个值，让 px→% 换算可预期
  const size = options.groupSizePx ?? 400;
  Object.defineProperty(group(), "clientWidth", {
    value: options.orientation === "vertical" ? 0 : size,
    configurable: true,
  });
  Object.defineProperty(group(), "clientHeight", {
    value: options.orientation === "vertical" ? size : 0,
    configurable: true,
  });

  return { ...result, group, handle, panels };
}

/** 初始化在 queueMicrotask 里执行，等它落地 */
async function flushInit() {
  await Promise.resolve();
  await Promise.resolve();
}

function pointerDown(target: HTMLElement, init: PointerEventInit = {}) {
  fireEvent.pointerDown(target, {
    button: 0,
    pointerId: 1,
    clientX: 100,
    clientY: 100,
    ...init,
  });
}

function pointerMove(target: HTMLElement, init: PointerEventInit = {}) {
  fireEvent.pointerMove(target, {
    pointerId: 1,
    clientX: 100,
    clientY: 100,
    ...init,
  });
}

function pointerUp(target: HTMLElement, init: PointerEventInit = {}) {
  fireEvent.pointerUp(target, { pointerId: 1, ...init });
}

describe("ResizablePanelGroup", () => {
  it("默认横向：role / data-slot / data-orientation / 类名", () => {
    const { group } = renderLayout();

    flush();

    expect(group()).toHaveAttribute("role", "group");
    flush();
    expect(group()).toHaveAttribute("data-slot", "resizable-panel-group");
    flush();
    expect(group()).toHaveAttribute("data-orientation", "horizontal");
    flush();
    expect(group()).toHaveClass("flex");
  });

  it("vertical 时写进 data-orientation", () => {
    const { group } = renderLayout({ orientation: "vertical" });

    flush();

    expect(group()).toHaveAttribute("data-orientation", "vertical");
  });

  it("透传其余属性与 classList", () => {
    const { container } = render(() => (
      <ResizablePanelGroup data-testid="group" class="my-class" />
    ));
    const group = container.querySelector(
      '[data-slot="resizable-panel-group"]',
    ) as HTMLElement;

    flush();

    expect(group).toHaveAttribute("data-testid", "group");
    flush();
    expect(group).toHaveClass("my-class");
  });

  it("拖拽期间注入全局光标样式并禁用文本选择，结束后还原", async () => {
    const { group, handle } = renderLayout();
    await flushInit();

    flush();

    expect(document.querySelector("[data-resizable-drag]")).toBeNull();

    pointerDown(handle());
    flush();

    const sheet = document.querySelector("[data-resizable-drag]");
    flush();
    expect(sheet).not.toBeNull();
    flush();
    expect(sheet?.textContent).toContain("cursor: ew-resize !important");
    flush();
    expect(document.body.style.userSelect).toBe("none");
    flush();
    expect(group()).toHaveAttribute("data-dragging", "");

    pointerUp(handle());

    flush();

    expect(document.querySelector("[data-resizable-drag]")).toBeNull();
    flush();
    expect(document.body.style.userSelect).toBe("");
  });

  it("纵向拖拽使用 ns-resize 光标", async () => {
    const { handle } = renderLayout({ orientation: "vertical" });
    await flushInit();

    pointerDown(handle());

    flush();

    expect(
      document.querySelector("[data-resizable-drag]")?.textContent,
    ).toContain("cursor: ns-resize !important");
  });
});

describe("ResizablePanel", () => {
  it("显式 id 与自动 id 都写进 data-panel-id", async () => {
    const { panels } = renderLayout();
    await flushInit();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-id", "a");
    flush();
    expect(panels()[0]).toHaveAttribute("id", "a");
    flush();
    expect(panels()[1]).toHaveAttribute("data-panel-id", "b");
  });

  it("初始化后 data-panel-size 反映归一化后的百分比", async () => {
    const { panels } = renderLayout();
    await flushInit();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "50");
    flush();
    expect(panels()[0].style.flexGrow).toBe("50");
  });

  it("初始化前统一使用等权 fallback，避免混合 defaultSize 导致比例失真", () => {
    const { panels } = renderLayout();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "1");
    expect(panels()[1]).toHaveAttribute("data-panel-size", "1");
    expect(panels()[0]?.style.flexGrow).toBe("1");
  });

  it("未指定 id 时自动生成 data-panel-id", async () => {
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel>A</ResizablePanel>
      </ResizablePanelGroup>
    ));
    await flushInit();
    const panel = container.querySelector(
      '[data-slot="resizable-panel"]',
    ) as HTMLElement;

    const id = panel.getAttribute("data-panel-id");
    flush();
    expect(id).toBeTruthy();
    // 自动 id 不写到 DOM 的 id 属性上（只有显式传入才透传）
    flush();
    expect(panel).not.toHaveAttribute("id");
  });

  it("父级用 signal 传 id/defaultSize：初值生效，后续改 default 不覆盖本地布局，且不触发未跟踪读取", async () => {
    const [id, setId] = createSignal("a");
    const [defaultSize, setDefaultSize] = createSignal(30);
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id={id()} defaultSize={defaultSize()}>
          面板 A
        </ResizablePanel>
        <ResizableHandle aria-label="调整" />
        <ResizablePanel id="b" defaultSize={70}>
          面板 B
        </ResizablePanel>
      </ResizablePanelGroup>
    ));
    await flushInit();
    const panel = container.querySelector(
      '[data-slot="resizable-panel"]',
    ) as HTMLElement;

    flush();
    expect(panel).toHaveAttribute("data-panel-id", "a");
    flush();
    expect(panel).toHaveAttribute("data-panel-size", "30");
    flush();
    expect(panel).toHaveAttribute("id", "a");

    setId("renamed");
    setDefaultSize(80);
    flush();
    flush();

    // id / defaultSize 都是初始化时的快照：父级后续改 default 不改变引擎身份与本地布局。
    expect(panel).toHaveAttribute("data-panel-id", "a");
    expect(panel).toHaveAttribute("data-panel-size", "30");
  });

  it("未指定 defaultSize 时 fallback 权重为 1", () => {
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="only">A</ResizablePanel>
      </ResizablePanelGroup>
    ));

    flush();

    expect(
      container.querySelector('[data-slot="resizable-panel"]'),
    ).toHaveAttribute("data-panel-size", "1");
  });

  it("style 传字符串时直接追加", () => {
    const { container } = render(() => (
      <ResizablePanelGroup>
        {/* 字符串 style 是运行时支持的写法（TS 类型只声明对象），用断言绕开类型 */}
        <ResizablePanel id="a" style={"background: red" as never}>
          A
        </ResizablePanel>
      </ResizablePanelGroup>
    ));
    const panel = container.querySelector(
      '[data-slot="resizable-panel"]',
    ) as HTMLElement;

    flush();

    expect(panel.style.background).toBe("red");
    flush();
    expect(panel.style.flexShrink).toBe("1");
    flush();
    expect(panel.style.flexBasis).toBe("0%");
  });

  it("style 传对象时转成 kebab-case，跳过 null/undefined", () => {
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel
          id="a"
          style={
            {
              backgroundColor: "red",
              borderTopWidth: undefined,
            } as never
          }
        >
          A
        </ResizablePanel>
      </ResizablePanelGroup>
    ));
    const panel = container.querySelector(
      '[data-slot="resizable-panel"]',
    ) as HTMLElement;

    flush();

    expect(panel.style.backgroundColor).toBe("red");
    flush();
    expect(panel.getAttribute("style")).not.toContain("border-top-width");
  });

  it("脱离 ResizablePanelGroup 使用时抛出中文错误", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() =>
      render(() => <ResizablePanel id="a">A</ResizablePanel>),
    ).toThrow("<ResizablePanel> 必须渲染在 <ResizablePanelGroup> 内部");

    spy.mockRestore();
  });
});

describe("ResizablePanel 命令式句柄", () => {
  function renderHandleFixture() {
    const [handle, setHandle] = createSignal<ResizablePanelHandle>();
    const events: string[] = [];
    const result = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel
          id="a"
          defaultSize={50}
          collapsible
          collapsedSize={0}
          minSize={10}
          panelRef={setHandle}
          onResize={(size) => events.push(`resize:${size}`)}
          onCollapse={() => events.push("collapse")}
          onExpand={() => events.push("expand")}
        >
          A
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="b" defaultSize={50}>
          B
        </ResizablePanel>
      </ResizablePanelGroup>
    ));

    const panel = () =>
      result.container.querySelector(
        '[data-slot="resizable-panel"]',
      ) as HTMLElement;

    return { ...result, handle, events, panel };
  }

  it("暴露 collapse / expand / resize / getSize / isCollapsed / isExpanded", async () => {
    const { handle, panel } = renderHandleFixture();
    await flushInit();

    flush();

    expect(handle()?.getSize()).toBe(50);
    flush();
    expect(handle()?.isCollapsed()).toBe(false);
    flush();
    expect(handle()?.isExpanded()).toBe(true);

    flush();

    expect(handle()?.collapse()).toBe(true);
    flush();
    expect(handle()?.isCollapsed()).toBe(true);
    flush();
    expect(panel()).toHaveAttribute("data-panel-collapsed", "");
    flush();
    expect(handle()?.getSize()).toBe(0);

    flush();

    expect(handle()?.expand()).toBe(true);
    flush();
    expect(handle()?.isCollapsed()).toBe(false);
    flush();
    expect(panel()).not.toHaveAttribute("data-panel-collapsed");
    // 折叠前记忆的尺寸
    flush();
    expect(handle()?.getSize()).toBe(50);

    handle()?.resize(20);
    flush();
    expect(handle()?.getSize()).toBe(20);
  });

  it("onResize / onCollapse / onExpand 随命令式操作触发", async () => {
    const { handle, events } = renderHandleFixture();
    await flushInit();

    handle()?.collapse();
    flush();
    handle()?.expand();

    flush();

    expect(events).toEqual(["resize:0", "collapse", "resize:50", "expand"]);
  });

  it("只有一个面板时 resize 直接把它设为 100%（没有相邻可分配）", async () => {
    const [handle, setHandle] = createSignal<ResizablePanelHandle>();
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="only" panelRef={setHandle}>
          A
        </ResizablePanel>
      </ResizablePanelGroup>
    ));
    await flushInit();

    handle()?.resize(30);

    flush();

    expect(
      container.querySelector('[data-slot="resizable-panel"]'),
    ).toHaveAttribute("data-panel-size", "100");
  });

  it("只有后邻居时 resize 通过与它重新分配", async () => {
    const [handle, setHandle] = createSignal<ResizablePanelHandle>();
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="a" defaultSize={50}>
          A
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="b" defaultSize={50} panelRef={setHandle}>
          B
        </ResizablePanel>
      </ResizablePanelGroup>
    ));
    await flushInit();

    handle()?.resize(30);

    const panels = container.querySelectorAll('[data-slot="resizable-panel"]');
    flush();
    expect(panels[0]).toHaveAttribute("data-panel-size", "70");
    flush();
    expect(panels[1]).toHaveAttribute("data-panel-size", "30");
  });

  it("不可折叠的面板 collapse/expand 返回 false", async () => {
    const [handle, setHandle] = createSignal<ResizablePanelHandle>();
    render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="a" panelRef={setHandle}>
          A
        </ResizablePanel>
      </ResizablePanelGroup>
    ));

    flush();

    expect(handle()?.collapse()).toBe(false);
    flush();
    expect(handle()?.expand()).toBe(false);
  });

  it("卸载时把句柄置回 undefined", async () => {
    const { handle, unmount } = renderHandleFixture();
    await flushInit();

    unmount();

    flush();

    expect(handle()).toBeUndefined();
  });
});

describe("ResizableHandle 用户处理器与 ref", () => {
  it("组合用户 onPointerDown/onKeyDown，并透传 ref", () => {
    const onPointerDown = vi.fn();
    const onKeyDown = vi.fn();
    let handleRef: HTMLElement | undefined;

    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="a">A</ResizablePanel>
        <ResizableHandle
          ref={(el) => {
            handleRef = el;
          }}
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
        />
        <ResizablePanel id="b">B</ResizablePanel>
      </ResizablePanelGroup>
    ));
    const handle = container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;

    fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
    fireEvent.pointerCancel(handle, { pointerId: 1 });
    fireEvent.lostPointerCapture(handle, { pointerId: 1 });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    flush();

    expect(onPointerDown).toHaveBeenCalledTimes(1);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(handleRef).toBe(handle);
  });
});

describe("ResizableHandle 用户 preventDefault", () => {
  it("用户阻止默认行为时跳过内部拖拽/键盘处理", () => {
    const prevent = vi.fn((event: Event) => event.preventDefault());
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="a">A</ResizablePanel>
        <ResizableHandle
          onPointerDown={prevent}
          onPointerMove={prevent}
          onPointerUp={prevent}
          onPointerCancel={prevent}
          onLostPointerCapture={prevent}
          onKeyDown={prevent}
        />
        <ResizablePanel id="b">B</ResizablePanel>
      </ResizablePanelGroup>
    ));
    const handle = container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;

    fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
    fireEvent.pointerMove(handle, { clientX: 140 });
    fireEvent.pointerUp(handle);
    fireEvent.pointerCancel(handle);
    fireEvent.lostPointerCapture(handle);
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    flush();

    expect(prevent).toHaveBeenCalledTimes(6);
  });
});

describe("ResizableHandle 无障碍契约", () => {
  it("横向 group 里分隔条是 vertical，并给出 aria-value*", async () => {
    const { handle } = renderLayout();
    await flushInit();

    flush();

    expect(handle()).toHaveAttribute("role", "separator");
    flush();
    expect(handle()).toHaveAttribute("aria-orientation", "vertical");
    flush();
    expect(handle()).toHaveAttribute("aria-valuenow", "50");
    flush();
    expect(handle()).toHaveAttribute("aria-valuemin", "0");
    flush();
    expect(handle()).toHaveAttribute("aria-valuemax", "100");
    flush();
    expect(handle()).toHaveAttribute("tabindex", "0");
  });

  it("纵向 group 里分隔条是 horizontal", () => {
    const { handle } = renderLayout({ orientation: "vertical" });

    flush();

    expect(handle()).toHaveAttribute("aria-orientation", "horizontal");
    flush();
    expect(handle()).toHaveAttribute("data-orientation", "vertical");
  });

  it("disabled 时不可聚焦并标记 data-disabled", () => {
    const { handle } = renderLayout({ disabled: true });

    flush();

    expect(handle()).toHaveAttribute("tabindex", "-1");
    flush();
    expect(handle()).toHaveAttribute("data-disabled", "");
  });

  it("withHandle 时渲染抓手", () => {
    const { handle } = renderLayout({ withHandle: true });

    flush();

    expect(handle().querySelector("div")).not.toBeNull();
  });

  it("默认不渲染抓手", () => {
    const { handle } = renderLayout();

    flush();

    expect(handle().querySelector("div")).toBeNull();
  });

  it("没有相邻面板时 aria-value* 回退到默认值", () => {
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizableHandle />
      </ResizablePanelGroup>
    ));
    const handle = container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;

    flush();

    expect(handle).toHaveAttribute("aria-valuenow", "0");
    flush();
    expect(handle).toHaveAttribute("aria-valuemax", "100");
  });

  it("aria-valuemin/max 反映两侧面板的真实约束", async () => {
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="a" defaultSize={50} minSize={30} maxSize={70}>
          A
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="b" defaultSize={50} minSize={20}>
          B
        </ResizablePanel>
      </ResizablePanelGroup>
    ));
    const handle = container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;
    await flushInit();

    flush();
    expect(handle).toHaveAttribute("aria-valuemin", "30");
    flush();
    expect(handle).toHaveAttribute("aria-valuemax", "70");
  });
});

describe("ResizableHandle 键盘调整", () => {
  async function setup(options: LayoutOptions = {}) {
    const layout = renderLayout(options);
    await flushInit();
    return layout;
  }

  it("ArrowRight 向右增大前一个面板（横向，kb 10px / 400px => 2.5%）", async () => {
    const { handle, panels } = await setup();

    fireEvent.keyDown(handle(), { key: "ArrowRight" });

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "52.5");
    flush();
    expect(panels()[1]).toHaveAttribute("data-panel-size", "47.5");
    // 回归：aria-valuenow 必须跟随尺寸（注册表变化 + store 更新都要能重算）
    flush();
    expect(handle()).toHaveAttribute("aria-valuenow", "53");
  });

  it("ArrowLeft 向左减小前一个面板", async () => {
    const { handle, panels } = await setup();

    fireEvent.keyDown(handle(), { key: "ArrowLeft" });

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "47.5");
  });

  it("ArrowDown / ArrowUp 在纵向布局下调整", async () => {
    const { handle, panels } = await setup({ orientation: "vertical" });

    fireEvent.keyDown(handle(), { key: "ArrowDown" });
    flush();
    expect(panels()[0]).toHaveAttribute("data-panel-size", "52.5");

    fireEvent.keyDown(handle(), { key: "ArrowUp" });
    flush();
    expect(panels()[0]).toHaveAttribute("data-panel-size", "50");
  });

  it("RTL 横向时方向取反", async () => {
    const { handle, group, panels } = await setup();
    group().style.direction = "rtl";

    fireEvent.keyDown(handle(), { key: "ArrowRight" });

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "47.5");
  });

  it("Home 把前一个面板收到 0，End 推到总和", async () => {
    const { handle, panels } = await setup();

    fireEvent.keyDown(handle(), { key: "Home" });
    flush();
    expect(panels()[0]).toHaveAttribute("data-panel-size", "0");
    flush();
    expect(panels()[1]).toHaveAttribute("data-panel-size", "100");

    fireEvent.keyDown(handle(), { key: "End" });
    flush();
    expect(panels()[0]).toHaveAttribute("data-panel-size", "100");
    flush();
    expect(panels()[1]).toHaveAttribute("data-panel-size", "0");
  });

  it("Enter / Space 切换折叠（可折叠的一侧）", async () => {
    const result = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="a" defaultSize={50} collapsible collapsedSize={0}>
          A
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="b" defaultSize={50}>
          B
        </ResizablePanel>
      </ResizablePanelGroup>
    ));
    await flushInit();
    const handle = result.container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;
    const panel = result.container.querySelector(
      '[data-slot="resizable-panel"]',
    ) as HTMLElement;

    fireEvent.keyDown(handle, { key: "Enter" });
    flush();
    expect(panel).toHaveAttribute("data-panel-collapsed", "");

    fireEvent.keyDown(handle, { key: " " });
    flush();
    expect(panel).not.toHaveAttribute("data-panel-collapsed");
  });

  it("前一个不可折叠、后一个可折叠时切换的是后一个（折叠后再展开）", async () => {
    const result = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="a" defaultSize={50}>
          A
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="b" defaultSize={50} collapsible collapsedSize={0}>
          B
        </ResizablePanel>
      </ResizablePanelGroup>
    ));
    await flushInit();
    const handle = result.container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;
    const panels = result.container.querySelectorAll(
      '[data-slot="resizable-panel"]',
    );

    fireEvent.keyDown(handle, { key: "Enter" });
    flush();
    expect(panels[1]).toHaveAttribute("data-panel-collapsed", "");

    fireEvent.keyDown(handle, { key: "Enter" });
    flush();
    expect(panels[1]).not.toHaveAttribute("data-panel-collapsed");
    flush();
    expect(panels[1]).toHaveAttribute("data-panel-size", "50");
  });

  it("两侧都不可折叠时 Enter 不改变布局", async () => {
    const { handle, panels } = await setup();

    fireEvent.keyDown(handle(), { key: "Enter" });

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "50");
    flush();
    expect(panels()[1]).toHaveAttribute("data-panel-size", "50");
  });

  it("无法识别的按键不阻止默认行为", async () => {
    const { handle } = await setup();

    const event = new KeyboardEvent("keydown", {
      key: "a",
      bubbles: true,
      cancelable: true,
    });
    handle().dispatchEvent(event);

    flush();

    expect(event.defaultPrevented).toBe(false);
  });

  it("disabled 时按键不产生任何调整", async () => {
    const { handle, panels } = await setup({ disabled: true });

    fireEvent.keyDown(handle(), { key: "ArrowRight" });

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "50");
  });

  it("RTL 横向时 ArrowLeft 增大前一个面板", async () => {
    const { handle, group, panels } = await setup();
    group().style.direction = "rtl";

    fireEvent.keyDown(handle(), { key: "ArrowLeft" });

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "52.5");
  });

  it("没有相邻面板时 Home/End 是空操作", async () => {
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizableHandle />
      </ResizablePanelGroup>
    ));
    const handle = container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;

    fireEvent.keyDown(handle, { key: "Home" });
    fireEvent.keyDown(handle, { key: "End" });

    flush();

    expect(container.querySelector('[data-slot="resizable-panel"]')).toBeNull();
  });
});

describe("ResizableHandle 指针拖拽", () => {
  async function setup(options: LayoutOptions = {}) {
    const layout = renderLayout(options);
    await flushInit();
    return layout;
  }

  it("拖拽先记录起点，pointermove 由 rAF 合并后写入布局，pointerup 提交", async () => {
    const onLayoutChange = vi.fn();
    const onDragging = vi.fn();
    const { handle, panels } = await setup({ onLayoutChange, onDragging });

    pointerDown(handle(), { clientX: 100 });
    flush();
    expect(onDragging).toHaveBeenCalledWith(true);

    pointerMove(handle(), { clientX: 140 });
    // 还没到帧回调：布局未变
    flush();
    expect(panels()[0]).toHaveAttribute("data-panel-size", "50");

    flushFrames();
    flush();
    expect(panels()[0]).toHaveAttribute("data-panel-size", "60");

    pointerUp(handle());
    flush();
    expect(onDragging).toHaveBeenLastCalledWith(false);
    flush();
    expect(onLayoutChange).toHaveBeenCalled();
  });

  it("一帧内多次 pointermove 只写一次布局（取最后一次位置）", async () => {
    const { handle, panels } = await setup();

    pointerDown(handle(), { clientX: 100 });
    pointerMove(handle(), { clientX: 120 });
    pointerMove(handle(), { clientX: 160 });

    flushFrames();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "65");
  });

  it("pointerup 时若还有未落地的帧，先结算再结束", async () => {
    const { handle, panels } = await setup();

    pointerDown(handle(), { clientX: 100 });
    pointerMove(handle(), { clientX: 140 });
    pointerUp(handle());

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "60");
  });

  it("纵向布局用 clientY 作为主轴", async () => {
    const { handle, panels } = await setup({ orientation: "vertical" });

    pointerDown(handle(), { clientY: 100 });
    pointerMove(handle(), { clientY: 140 });
    flushFrames();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "60");
  });

  it("RTL 横向时拖拽方向取反", async () => {
    const { handle, group, panels } = await setup();
    group().style.direction = "rtl";

    pointerDown(handle(), { clientX: 100 });
    pointerMove(handle(), { clientX: 140 });
    flushFrames();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "40");
  });

  it("主轴尺寸为 0 时按 1px 兜底（避免除零）", async () => {
    const { group, handle, panels } = await setup();
    Object.defineProperty(group(), "clientWidth", {
      value: 0,
      configurable: true,
    });

    pointerDown(handle(), { clientX: 100 });
    pointerMove(handle(), { clientX: 101 });
    flushFrames();

    // 1px / 1px * 100 = 100% 增量，但被上一个面板的 max 约束到 100
    flush();
    expect(panels()[0]).toHaveAttribute("data-panel-size", "100");
  });

  it("disabled 时 pointerdown 不进入拖拽", async () => {
    const onDragging = vi.fn();
    const { handle } = await setup({ disabled: true, onDragging });

    pointerDown(handle());

    flush();

    expect(onDragging).not.toHaveBeenCalled();
  });

  it("非左键不进入拖拽", async () => {
    const onDragging = vi.fn();
    const { handle } = await setup({ onDragging });

    pointerDown(handle(), { button: 2 });

    flush();

    expect(onDragging).not.toHaveBeenCalled();
  });

  it("没有相邻面板时不进入拖拽", async () => {
    const onDragging = vi.fn();
    const { container } = render(() => (
      <ResizablePanelGroup>
        <ResizableHandle onDragging={onDragging} />
      </ResizablePanelGroup>
    ));
    const handle = container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;

    pointerDown(handle);

    flush();

    expect(onDragging).not.toHaveBeenCalled();
  });

  it("拖拽结束后才落地的帧不会重复应用（flush 的 drag 守卫）", async () => {
    const { handle, panels } = await setup();

    pointerDown(handle(), { clientX: 100 });
    pointerMove(handle(), { clientX: 140 });
    pointerUp(handle());
    flush();
    expect(panels()[0]).toHaveAttribute("data-panel-size", "60");

    // 测试桩不真正取消帧：这一帧代表「拖拽已结束才到达」的回调
    flushFrames();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "60");
  });

  it("拖拽中卸载时取消尚未落地的帧", async () => {
    const { handle, unmount } = await setup();

    pointerDown(handle(), { clientX: 100 });
    pointerMove(handle(), { clientX: 140 });

    flush();

    expect(() => unmount()).not.toThrow();
    flushFrames();
  });

  it("未进入拖拽时的 pointermove / pointerup 是空操作", async () => {
    const { handle, panels } = await setup();

    pointerMove(handle(), { clientX: 300 });
    pointerUp(handle());
    flushFrames();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "50");
  });

  it("pointerId 不匹配的 move/up 被忽略", async () => {
    const { handle, panels } = await setup();

    pointerDown(handle(), { pointerId: 1, clientX: 100 });
    pointerMove(handle(), { pointerId: 2, clientX: 300 });
    flushFrames();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "50");
  });

  it("指针捕获丢失后不再响应 move", async () => {
    const { handle, panels } = await setup();

    pointerDown(handle(), { clientX: 100 });
    captured.clear();
    pointerMove(handle(), { clientX: 140 });
    flushFrames();

    flush();

    expect(panels()[0]).toHaveAttribute("data-panel-size", "50");
  });
});

describe("ResizableHandle - 没有相邻面板（回归）", () => {
  it("孤立分隔条上按方向键安全早退，不抛错也不触发布局变更", async () => {
    // `registry.adjacent` 会沿 previousElementSibling / nextElementSibling
    // 找已注册面板；分隔条放在所有面板之前时两侧都找不到，
    // 于是 nudgeAdjacent / setAdjacentSize 里的 `if (!adjacent) return;`
    // 这一侧才可达（此前无用例）。
    const onLayoutChange = vi.fn();
    const result = render(() => (
      <ResizablePanelGroup onLayoutChange={onLayoutChange}>
        <ResizableHandle aria-label="孤立分隔条" />
        <ResizablePanel id="a" defaultSize={50}>
          面板 A
        </ResizablePanel>
        <ResizablePanel id="b" defaultSize={50}>
          面板 B
        </ResizablePanel>
      </ResizablePanelGroup>
    ));

    const group = result.container.querySelector(
      '[data-slot="resizable-panel-group"]',
    ) as HTMLElement;
    Object.defineProperty(group, "clientWidth", {
      value: 400,
      configurable: true,
    });
    Object.defineProperty(group, "clientHeight", {
      value: 0,
      configurable: true,
    });

    const handle = result.container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;
    await flushInit();
    onLayoutChange.mockClear();

    flush();

    expect(() => {
      fireEvent.keyDown(handle, { key: "ArrowRight" });
      fireEvent.keyDown(handle, { key: "ArrowLeft" });
    }).not.toThrow();

    flush();

    expect(onLayoutChange).not.toHaveBeenCalled();
  });

  it("孤立分隔条上的拖拽也不改布局", async () => {
    const onLayoutChange = vi.fn();
    const result = render(() => (
      <ResizablePanelGroup onLayoutChange={onLayoutChange}>
        <ResizableHandle aria-label="孤立分隔条" />
        <ResizablePanel id="a" defaultSize={50}>
          面板 A
        </ResizablePanel>
      </ResizablePanelGroup>
    ));

    const group = result.container.querySelector(
      '[data-slot="resizable-panel-group"]',
    ) as HTMLElement;
    Object.defineProperty(group, "clientWidth", {
      value: 400,
      configurable: true,
    });
    Object.defineProperty(group, "clientHeight", {
      value: 0,
      configurable: true,
    });

    const handle = result.container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;
    await flushInit();
    onLayoutChange.mockClear();

    pointerDown(handle);
    pointerMove(handle, { clientX: 260 });
    flushFrames();
    pointerUp(handle);

    flush();

    expect(onLayoutChange).not.toHaveBeenCalled();
  });
});

describe("ResizableHandle - 拖拽中途面板卸载（回归）", () => {
  it("相邻面板在排帧之后卸载时，帧回调里的相邻解析安全早退", async () => {
    // `setAdjacentSize` 的 `if (!adjacent) return;` 只在"pointerdown 时相邻对还在、
    // 帧回调执行时已经不在"这一竞态下才可达：拖拽开始前 onPointerDown 已用同一个
    // resolveAdjacent 把关，Home/End 也先在调用处判过。
    const [showB, setShowB] = createSignal(true);
    const result = render(() => (
      <ResizablePanelGroup>
        <ResizablePanel id="a" defaultSize={50}>
          面板 A
        </ResizablePanel>
        <ResizableHandle aria-label="调整" />
        <Show when={showB()}>
          <ResizablePanel id="b" defaultSize={50}>
            面板 B
          </ResizablePanel>
        </Show>
      </ResizablePanelGroup>
    ));

    const group = result.container.querySelector(
      '[data-slot="resizable-panel-group"]',
    ) as HTMLElement;
    Object.defineProperty(group, "clientWidth", {
      value: 400,
      configurable: true,
    });
    Object.defineProperty(group, "clientHeight", {
      value: 0,
      configurable: true,
    });

    const handle = result.container.querySelector(
      '[data-slot="resizable-handle"]',
    ) as HTMLElement;
    await flushInit();

    pointerDown(handle);
    // 排一帧（pending 已写入），但先不执行
    pointerMove(handle, { clientX: 160 });

    // 面板 B 卸载 → 分隔条不再有相邻对
    setShowB(false);
    await flushInit();

    flush();

    expect(() => flushFrames()).not.toThrow();
    flush();
    expect(() => pointerUp(handle)).not.toThrow();
  });
});
