import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContextMenu } from "~/components/context-menu/ContextMenu/ContextMenu";
import { ContextMenuTrigger } from "~/components/context-menu/ContextMenuTrigger/ContextMenuTrigger";
import { useContextMenuContext } from "~/components/context-menu/ContextMenu/ContextMenu.context";
import type { ContextMenuContextValue } from "~/components/context-menu/context-menu.types";

/**
 * ContextMenu 根组件不渲染自己的 DOM，只做状态管理。
 * 因此这里用一个探针子组件把 context 取出来，断言"对外暴露的状态与动作"。
 */
function Probe(props: { capture: (ctx: ContextMenuContextValue) => void }) {
  props.capture(useContextMenuContext("Probe"));
  return <div data-slot="probe" />;
}

function setup(props: Record<string, unknown> = {}): ContextMenuContextValue {
  let ctx!: ContextMenuContextValue;
  render(() => (
    <ContextMenu {...props}>
      <Probe
        capture={(value) => {
          ctx = value;
        }}
      />
    </ContextMenu>
  ));
  return ctx;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ContextMenu - 打开状态", () => {
  it("默认关闭", () => {
    const ctx = setup();
    flush();
    flush();

    expect(ctx.open()).toBe(false);
  });

  it("defaultOpen 时初始打开", () => {
    const ctx = setup({ defaultOpen: true });
    flush();
    flush();

    expect(ctx.open()).toBe(true);
  });

  it("父级用 signal 传 defaultOpen：初值生效，后续改 default 不覆盖本地开关状态", () => {
    const [defaultOpen, setDefaultOpen] = createSignal(true);
    let ctx!: ContextMenuContextValue;
    render(() => (
      <ContextMenu defaultOpen={defaultOpen()}>
        <Probe
          capture={(value) => {
            ctx = value;
          }}
        />
      </ContextMenu>
    ));
    flush();
    flush();
    expect(ctx.open()).toBe(true);

    setDefaultOpen(false);
    flush();
    flush();

    expect(ctx.open()).toBe(true);
  });

  it("非受控下 openAt 写入内部状态并回调 onOpenChange", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();

    ctx.openAt(10, 20, undefined, undefined, "trigger-press");

    flush();
    flush();

    expect(ctx.open()).toBe(true);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("受控模式下 openAt 只回调，内部状态由外部 open 决定", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ open: false, onOpenChange });
    flush();

    ctx.openAt(10, 20, undefined, undefined, "trigger-press");

    flush();
    flush();

    expect(ctx.open()).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("disabled 时 openAt 被忽略且不回调", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ disabled: true, onOpenChange });
    flush();

    ctx.openAt(10, 20, undefined, undefined, "trigger-press");

    flush();
    flush();

    expect(ctx.open()).toBe(false);
    flush();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("已打开时再次 openAt 只更新锚点，不重复回调", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();

    ctx.openAt(10, 20, undefined, undefined, "trigger-press");

    flush();
    const firstAnchor = ctx.anchor();
    ctx.openAt(80, 90, undefined, undefined, "trigger-press");
    flush();
    flush();

    expect(ctx.open()).toBe(true);
    flush();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(ctx.anchor()).not.toBe(firstAnchor);
    flush();
    expect(ctx.anchor()?.getBoundingClientRect().x).toBe(80);
    flush();
    expect(ctx.anchor()?.getBoundingClientRect().y).toBe(90);
  });

  it("onOpenChange 里 cancel() 会阻止关闭（回归）", () => {
    // 此前 commit 先写状态再回调、且从不检查 isCanceled，
    // 于是类型文档承诺的 details.cancel() 拦不住关闭
    const onOpenChange = vi.fn(
      (_next: boolean, details: { cancel: () => void }) => details.cancel(),
    );
    const ctx = setup({ defaultOpen: true, onOpenChange });
    flush();

    ctx.closeAll("escape-key");

    flush();
    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(ctx.open()).toBe(true);
  });

  it("cancel() 后不归还焦点（菜单并没有真的关闭）", () => {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    const focusSpy = vi.spyOn(trigger, "focus");
    const onOpenChange = vi.fn(
      (_next: boolean, details: { cancel: () => void }) => details.cancel(),
    );
    const ctx = setup({ defaultOpen: true, onOpenChange });
    flush();
    ctx.setTrigger(trigger);

    ctx.closeAll("escape-key");

    flush();
    flush();

    expect(focusSpy).not.toHaveBeenCalled();
    flush();
    expect(ctx.open()).toBe(true);
  });

  it("受控模式下 cancel() 同样阻止回调后的默认行为", () => {
    const onOpenChange = vi.fn(
      (_next: boolean, details: { cancel: () => void }) => details.cancel(),
    );
    const ctx = setup({ open: true, onOpenChange });
    flush();

    ctx.closeAll("escape-key");

    flush();
    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    flush();
    expect(ctx.open()).toBe(true);
  });

  it("已关闭时 closeAll 直接返回，不回调", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();

    ctx.closeAll("escape-key");

    flush();
    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("事件详情携带 reason 与原始事件", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();
    const event = new MouseEvent("contextmenu");

    ctx.openAt(1, 2, undefined, event, "trigger-press");

    flush();

    const details = onOpenChange.mock.calls[0]![1] as {
      reason: string;
      event: Event;
    };
    flush();
    expect(details.reason).toBe("trigger-press");
    flush();
    expect(details.event).toBe(event);
  });

  it("受控模式下外部把 open 回写为 true 时 UI 跟随", () => {
    const [open, setOpen] = createSignal(false);
    let ctx!: ContextMenuContextValue;
    render(() => (
      <ContextMenu open={open()}>
        <Probe
          capture={(value) => {
            ctx = value;
          }}
        />
      </ContextMenu>
    ));
    flush();

    expect(ctx.open()).toBe(false);

    setOpen(true);
    flush();

    expect(ctx.open()).toBe(true);
  });

  it("先 openAt 后关闭，外部受控重新打开时回退到触发器当前位置", () => {
    const [open, setOpen] = createSignal(false);
    let ctx!: ContextMenuContextValue;
    render(() => (
      <ContextMenu open={open()} onOpenChange={setOpen}>
        <ContextMenuTrigger>区域</ContextMenuTrigger>
        <Probe
          capture={(value) => {
            ctx = value;
          }}
        />
      </ContextMenu>
    ));
    flush();

    ctx.openAt(11, 22, undefined, undefined, "trigger-press");
    flush();
    expect(ctx.anchor()?.getBoundingClientRect()).toMatchObject({
      x: 11,
      y: 22,
    });
    ctx.closeAll("escape-key");
    flush();
    expect(ctx.open()).toBe(false);

    const trigger = document.querySelector(
      '[data-slot="context-menu-trigger"]',
    ) as HTMLElement;
    trigger.getBoundingClientRect = () =>
      ({
        left: 200,
        top: 100,
        width: 40,
        height: 20,
        x: 200,
        y: 100,
        right: 240,
        bottom: 120,
        toJSON: () => ({}),
      }) as DOMRect;
    setOpen(true);
    flush();

    expect(ctx.anchor()?.getBoundingClientRect()).toMatchObject({
      x: 220,
      y: 110,
    });
  });
});

describe("ContextMenu - 默认值", () => {
  it("loopFocus / orientation / highlightItemOnHover / modal 默认值对齐 Base UI", () => {
    const ctx = setup();
    flush();
    flush();

    expect(ctx.loopFocus()).toBe(true);
    flush();
    expect(ctx.orientation()).toBe("vertical");
    flush();
    expect(ctx.highlightItemOnHover()).toBe(true);
  });

  it("显式传入时覆盖默认值", () => {
    const ctx = setup({
      loopFocus: false,
      orientation: "horizontal",
      highlightItemOnHover: false,
    });
    flush();
    flush();

    expect(ctx.loopFocus()).toBe(false);
    flush();
    expect(ctx.orientation()).toBe("horizontal");
    flush();
    expect(ctx.highlightItemOnHover()).toBe(false);
  });
});

describe("ContextMenu - 浮层内部判定", () => {
  it("null 与文本节点都不算菜单内部", () => {
    const ctx = setup();
    flush();
    flush();

    expect(ctx.isInsideMenu(null)).toBe(false);
    flush();
    expect(ctx.isInsideMenu(document.createTextNode("x"))).toBe(false);
  });

  it("注册后的浮层元素及其后代算内部，注销后不算", () => {
    const ctx = setup();
    flush();
    const menu = document.createElement("div");
    const child = document.createElement("span");
    menu.appendChild(child);
    document.body.appendChild(menu);

    const unregister = ctx.registerMenuElement(menu);
    flush();

    expect(ctx.isInsideMenu(menu)).toBe(true);
    flush();
    expect(ctx.isInsideMenu(child)).toBe(true);

    unregister();
    flush();

    expect(ctx.isInsideMenu(menu)).toBe(false);
  });
});

describe("ContextMenu - 关闭与焦点归还", () => {
  function attachTrigger(ctx: ContextMenuContextValue): {
    trigger: HTMLButtonElement;
    focus: ReturnType<typeof vi.fn>;
  } {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    const focus = vi.fn();
    trigger.focus = focus;
    ctx.setTrigger(trigger);
    flush();
    return { trigger, focus };
  }

  it("非 outside-press 关闭时把焦点还给触发器", () => {
    const ctx = setup({ defaultOpen: true });
    flush();
    const { focus } = attachTrigger(ctx);

    ctx.closeAll("escape-key");

    flush();
    flush();

    expect(ctx.open()).toBe(false);
    flush();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("outside-press 关闭时焦点留在用户点击处，不抢回触发器", () => {
    const ctx = setup({ defaultOpen: true });
    flush();
    const { focus } = attachTrigger(ctx);

    ctx.closeAll("outside-press");

    flush();
    flush();

    expect(ctx.open()).toBe(false);
    flush();
    expect(focus).not.toHaveBeenCalled();
  });

  it("finalFocus=false 时不归还焦点", () => {
    const ctx = setup({ defaultOpen: true });
    flush();
    const { focus } = attachTrigger(ctx);
    ctx.setFinalFocus(false);
    flush();

    ctx.closeAll("escape-key");

    flush();
    flush();

    expect(focus).not.toHaveBeenCalled();
  });

  it("触发器缺失或没有 focus 方法时仍能正常关闭", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ defaultOpen: true, onOpenChange });
    flush();

    ctx.closeAll("escape-key");

    flush();
    flush();
    expect(ctx.open()).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());

    // 再次打开并换上一个没有 focus 方法的"触发器"
    ctx.openAt(1, 2, undefined, undefined, "trigger-press");
    flush();
    ctx.setTrigger({} as HTMLElement);
    ctx.closeAll("escape-key");
    flush();
    flush();

    expect(ctx.open()).toBe(false);
  });
});

describe("ContextMenu - 文档级监听", () => {
  function openAtBody(ctx: ContextMenuContextValue) {
    ctx.openAt(10, 20, undefined, undefined, "trigger-press");
    flush();
    flush();
    expect(ctx.open()).toBe(true);
  }

  it("左键点击菜单外部关闭（outside-press）", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();
    openAtBody(ctx);

    fireEvent.pointerDown(document.body, { button: 0 });
    flush();

    expect(ctx.open()).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "outside-press" }),
    );
  });

  it("右键的 pointerdown 交给 contextmenu 处理，不会先关一帧", () => {
    const ctx = setup();
    flush();
    openAtBody(ctx);

    fireEvent.pointerDown(document.body, { button: 2 });
    flush();

    expect(ctx.open()).toBe(true);
  });

  it("菜单内部按下不关闭", () => {
    const ctx = setup();
    flush();
    openAtBody(ctx);
    const menu = document.createElement("div");
    document.body.appendChild(menu);
    ctx.registerMenuElement(menu);

    fireEvent.pointerDown(menu, { button: 0 });
    flush();

    expect(ctx.open()).toBe(true);
  });

  it("菜单外再次右键关闭", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();
    openAtBody(ctx);

    fireEvent.contextMenu(document.body);
    flush();

    expect(ctx.open()).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "outside-press" }),
    );
  });

  it("Escape 兜底关闭菜单并标记 escape-key", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();
    openAtBody(ctx);

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    expect(ctx.open()).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
  });

  it("浮层已 preventDefault 的 Escape 不重复关闭", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();
    openAtBody(ctx);

    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    event.preventDefault();
    document.dispatchEvent(event);
    flush();

    expect(ctx.open()).toBe(true);
    flush();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it("Escape 之外的按键不关闭", () => {
    const ctx = setup();
    flush();
    openAtBody(ctx);

    fireEvent.keyDown(document, { key: "a" });
    flush();

    expect(ctx.open()).toBe(true);
  });

  it("关闭后卸载文档级监听，后续事件不再触发回调", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();
    openAtBody(ctx);

    ctx.closeAll("escape-key");

    flush();
    onOpenChange.mockClear();

    fireEvent.pointerDown(document.body, { button: 0 });
    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("ContextMenuContext - 上下文约束", () => {
  it("脱离 <ContextMenu> 使用时抛中文错误", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    flush();

    expect(() =>
      render(() => {
        useContextMenuContext("ContextMenuTrigger");
        return <div />;
      }),
    ).toThrow("<ContextMenuTrigger> 必须渲染在 <ContextMenu> 内部");

    spy.mockRestore();
  });
});

describe("ContextMenu - 非元素目标与菜单内右键", () => {
  it("在已注册的浮层内部再次右键不会关闭", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();
    ctx.openAt(10, 20, undefined, undefined, "trigger-press");
    flush();
    const menu = document.createElement("div");
    document.body.appendChild(menu);
    ctx.registerMenuElement(menu);

    menu.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true }),
    );
    flush();

    expect(ctx.open()).toBe(true);
    flush();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it("contextmenu 落在非元素节点（文本节点）上按外部处理", () => {
    const onOpenChange = vi.fn();
    const ctx = setup({ onOpenChange });
    flush();
    ctx.openAt(10, 20, undefined, undefined, "trigger-press");
    flush();
    const text = document.createTextNode("纯文本");
    document.body.appendChild(text);

    text.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true }),
    );
    flush();

    expect(ctx.open()).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "outside-press" }),
    );
  });
});
