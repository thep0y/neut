import { createRoot, createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFocusTrap } from "~/hooks/useFocusTrap";

/**
 * useFocusTrap：Tab 循环 + 可选焦点还原。
 * 这里直接驱动 hook（不经过 Dialog），覆盖各类焦点边界与 SSR 构造安全。
 */
function makeSurface() {
  const surface = document.createElement("div");
  surface.tabIndex = -1;
  surface.innerHTML = `<button id="first">first</button><button id="middle">middle</button><button id="last">last</button>`;
  document.body.appendChild(surface);
  return surface;
}

function pressTab(surface: HTMLElement, shiftKey = false) {
  const event = new KeyboardEvent("keydown", {
    key: "Tab",
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  surface.dispatchEvent(event);
  return event;
}

/** 在 owner 内创建 hook，返回 trap、surface 与清理解绑函数 */
function setupTrap(hasItems = true) {
  const surface = hasItems ? makeSurface() : document.createElement("div");
  if (!hasItems) {
    surface.tabIndex = -1;
    document.body.appendChild(surface);
  }
  let trap!: ReturnType<typeof useFocusTrap>;
  const dispose = createRoot((disposeRoot) => {
    trap = useFocusTrap(() => true);
    return disposeRoot;
  });
  const onKeyDown = trap.handleKeyDown;
  surface.addEventListener("keydown", onKeyDown);
  return {
    surface,
    dispose: () => {
      surface.removeEventListener("keydown", onKeyDown);
      dispose();
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("useFocusTrap - SSR 安全", () => {
  it("document 不存在时构造 hook 不抛错", () => {
    vi.stubGlobal("document", undefined);

    expect(() => {
      createRoot(() => {
        useFocusTrap(() => false);
      });
    }).not.toThrow();
  });
});

describe("useFocusTrap - 焦点还原", () => {
  it("关闭时把焦点还原到打开前的元素", () => {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    trigger.focus();

    const [open, setOpen] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useFocusTrap(open);
      return disposeRoot;
    });

    setOpen(true);
    flush();
    expect(document.activeElement).toBe(trigger);

    setOpen(false);
    flush();
    expect(document.activeElement).toBe(trigger);
    dispose();
  });

  it("打开前焦点在 body 时，关闭不主动抢焦点", () => {
    (document.body as HTMLElement).focus();
    const [open, setOpen] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useFocusTrap(open);
      return disposeRoot;
    });

    setOpen(true);
    flush();
    setOpen(false);
    flush();
    expect(document.activeElement).toBe(document.body);
    dispose();
  });

  it("restoreFocus=false 时关闭不还原焦点", () => {
    const trigger = document.createElement("button");
    const other = document.createElement("button");
    document.body.append(trigger, other);
    trigger.focus();

    const [open, setOpen] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useFocusTrap(open, { restoreFocus: false });
      return disposeRoot;
    });

    setOpen(true);
    flush();
    other.focus();
    setOpen(false);
    flush();
    expect(document.activeElement).toBe(other);
    dispose();
  });

  it("activeElement 为 null（受控打开）时不抛错，关闭也不还原", () => {
    const getter = vi
      .spyOn(document, "activeElement", "get")
      .mockReturnValue(null);
    const [open, setOpen] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useFocusTrap(open);
      return disposeRoot;
    });

    setOpen(true);
    flush();
    setOpen(false);
    flush();
    expect(document.activeElement).toBeNull();
    dispose();
    getter.mockRestore();
  });
});

describe("useFocusTrap - Tab 循环", () => {
  it("焦点在最后一项时 Tab 回到第一项", () => {
    const { surface, dispose } = setupTrap();
    surface.querySelector<HTMLElement>("#last")!.focus();

    const event = pressTab(surface);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(surface.querySelector("#first"));
    dispose();
  });

  it("焦点在第一项时 Shift+Tab 回到最后一项", () => {
    const { surface, dispose } = setupTrap();
    surface.querySelector<HTMLElement>("#first")!.focus();

    const event = pressTab(surface, true);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(surface.querySelector("#last"));
    dispose();
  });

  it("跳过浏览器判定为不可见的节点", () => {
    const { surface, dispose } = setupTrap();
    const first = surface.querySelector<HTMLElement>("#first")!;
    Object.defineProperty(first, "checkVisibility", {
      configurable: true,
      value: () => false,
    });
    surface.focus();

    const event = pressTab(surface);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(surface.querySelector("#middle"));
    dispose();
  });

  it("跳过 tabindex=-1 的原生控件", () => {
    const { surface, dispose } = setupTrap();
    const first = surface.querySelector<HTMLButtonElement>("#first")!;
    first.tabIndex = -1;

    surface.focus();
    const event = pressTab(surface);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(surface.querySelector("#middle"));
    dispose();
  });

  it("跳过位于 inert 祖先内的按钮", () => {
    const { surface, dispose } = setupTrap();
    const first = surface.querySelector<HTMLElement>("#first")!;
    const wrapper = document.createElement("div");
    wrapper.setAttribute("inert", "");
    surface.insertBefore(wrapper, first);
    wrapper.appendChild(first);
    surface.focus();

    const event = pressTab(surface);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(surface.querySelector("#middle"));
    dispose();
  });

  it("checkVisibility=true 但布局矩形为空时仍跳过", () => {
    const { surface, dispose } = setupTrap();
    const first = surface.querySelector<HTMLElement>("#first")!;
    const middle = surface.querySelector<HTMLElement>("#middle")!;
    Object.defineProperty(first, "checkVisibility", {
      configurable: true,
      value: () => true,
    });
    first.getClientRects = () => [] as unknown as DOMRectList;
    Object.defineProperty(middle, "checkVisibility", {
      configurable: true,
      value: () => true,
    });
    middle.getClientRects = () =>
      [{ width: 10, height: 10 }] as unknown as DOMRectList;
    surface.focus();

    const event = pressTab(surface);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(middle);
    dispose();
  });

  it("焦点在容器上时 Tab 进第一项、Shift+Tab 进最后一项", () => {
    const { surface, dispose } = setupTrap();
    surface.focus();

    const forward = pressTab(surface);
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(surface.querySelector("#first"));

    surface.focus();
    const backward = pressTab(surface, true);
    expect(backward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(surface.querySelector("#last"));
    dispose();
  });

  it("焦点在中间项时不拦截 Tab / Shift+Tab", () => {
    const { surface, dispose } = setupTrap();
    surface.querySelector<HTMLElement>("#middle")!.focus();

    expect(pressTab(surface).defaultPrevented).toBe(false);
    expect(pressTab(surface, true).defaultPrevented).toBe(false);
    dispose();
  });

  it("没有可聚焦元素时 Tab 聚焦容器本身", () => {
    const { surface, dispose } = setupTrap(false);

    const event = pressTab(surface);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(surface);
    dispose();
  });

  it("非 Tab 键不拦截", () => {
    const { surface, dispose } = setupTrap();
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });

    surface.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    dispose();
  });
});

describe("useFocusTrap - inertBackground", () => {
  /** 背景宿主 + 一个包含浮层内容的 body 子节点（模拟 Portal 行为）。 */
  function setupBackground() {
    const background = document.createElement("div");
    const backgroundButton = document.createElement("button");
    background.appendChild(backgroundButton);
    document.body.appendChild(background);

    const floatingHost = document.createElement("div");
    const surface = document.createElement("div");
    surface.setAttribute("data-slot", "dialog-content");
    surface.tabIndex = -1;
    floatingHost.appendChild(surface);
    document.body.appendChild(floatingHost);

    backgroundButton.focus();
    return { background, backgroundButton, floatingHost, surface };
  }

  it("打开时把背景设为 inert、浮层宿主保持可交互，关闭时先解除 inert 再还原焦点", () => {
    const { background, backgroundButton, floatingHost, surface } =
      setupBackground();
    const [open, setOpen] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useFocusTrap(open, { inertBackground: true });
      return disposeRoot;
    });

    setOpen(true);
    flush();
    expect(background).toHaveAttribute("inert");
    expect(floatingHost).not.toHaveAttribute("inert");

    // 焦点移入浮层后关闭：还原焦点时背景必须已经解除 inert，
    // 否则真实浏览器会忽略 focus() 调用。
    surface.focus();
    let inertWhenFocused: boolean | undefined;
    backgroundButton.addEventListener("focus", () => {
      inertWhenFocused = background.hasAttribute("inert");
    });

    setOpen(false);
    flush();

    expect(inertWhenFocused).toBe(false);
    expect(document.activeElement).toBe(backgroundButton);
    expect(background).not.toHaveAttribute("inert");
    dispose();
  });

  it("未开启 inertBackground 时不会改动背景，关闭仍还原焦点", () => {
    const { background, backgroundButton } = setupBackground();
    const [open, setOpen] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useFocusTrap(open);
      return disposeRoot;
    });

    setOpen(true);
    flush();
    expect(background).not.toHaveAttribute("inert");

    const other = document.createElement("button");
    document.body.appendChild(other);
    other.focus();

    setOpen(false);
    flush();

    expect(background).not.toHaveAttribute("inert");
    expect(document.activeElement).toBe(backgroundButton);
    dispose();
  });

  it("inertBackground=true 且 restoreFocus=false 时关闭仍释放背景 inert", () => {
    const { background, surface } = setupBackground();
    const [open, setOpen] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useFocusTrap(open, { inertBackground: true, restoreFocus: false });
      return disposeRoot;
    });

    setOpen(true);
    flush();
    expect(background).toHaveAttribute("inert");

    surface.focus();
    setOpen(false);
    flush();

    expect(background).not.toHaveAttribute("inert");
    expect(document.activeElement).toBe(surface);
    dispose();
  });

  it("打开期间卸载 owner 时会先解除背景 inert 再还原焦点", () => {
    const { background, backgroundButton, surface } = setupBackground();
    const [open, setOpen] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useFocusTrap(open, { inertBackground: true });
      return disposeRoot;
    });

    setOpen(true);
    flush();
    surface.focus();
    let inertWhenFocused: boolean | undefined;
    backgroundButton.addEventListener("focus", () => {
      inertWhenFocused = background.hasAttribute("inert");
    });

    dispose();
    flush();

    expect(inertWhenFocused).toBe(false);
    expect(document.activeElement).toBe(backgroundButton);
    expect(background).not.toHaveAttribute("inert");
  });
});
