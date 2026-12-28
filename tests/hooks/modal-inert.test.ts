import { createRoot, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `modal-inert` 用模块级引用计数与已 inert 集合，状态会在测试之间残留。
 * 每个用例 `resetModules()` 后重新 import，拿到干净的模块实例
 * （TESTING.md §5.6 要求显式重置模块级可变状态）。
 */
async function freshModule() {
  vi.resetModules();
  return import("~/hooks/modal-inert");
}

function appendHost(): HTMLDivElement {
  const host = document.createElement("div");
  document.body.appendChild(host);
  return host;
}

beforeEach(() => {
  document.body.innerHTML = "";
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("modal-inert - SSR 与空 body", () => {
  it("document 不存在时返回安全的释放函数，且不污染后续锁定", async () => {
    const { acquireModalInert } = await freshModule();
    const originalDocument = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: undefined,
    });
    try {
      const release = acquireModalInert();
      expect(release).toBeTypeOf("function");
      // 释放幂等：SSR 下重复调用也不应抛错。
      release();
      release();
    } finally {
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: originalDocument,
      });
    }

    // SSR 分支不应改动引用计数：恢复 document 后第一次真实 acquire 就能生效，
    // 并能在释放时正常移除 inert。
    const host = appendHost();
    const release = acquireModalInert();
    expect(host).toHaveAttribute("inert");
    release();
    expect(host).not.toHaveAttribute("inert");
  });

  it("document.body 为 null 时安全降级为 no-op，不增加引用计数", async () => {
    const { acquireModalInert } = await freshModule();
    const originalDocument = globalThis.document;
    vi.stubGlobal("document", { body: null });
    let release: (() => void) | undefined;
    try {
      release = acquireModalInert();
      expect(release).toBeTypeOf("function");
      release();
      release();
    } finally {
      vi.stubGlobal("document", originalDocument);
    }

    // 若 body 为 null 时错误地加了计数，下一次 acquire 释放后 inert 会残留。
    const host = appendHost();
    const releaseAfterRestore = acquireModalInert();
    expect(host).toHaveAttribute("inert");
    releaseAfterRestore();
    expect(host).not.toHaveAttribute("inert");
  });

  it("body 没有任何子节点时 acquire/release 不抛错，也不残留锁状态", async () => {
    const { acquireModalInert } = await freshModule();
    const release = acquireModalInert();
    release();

    const host = appendHost();
    const nextRelease = acquireModalInert();
    expect(host).toHaveAttribute("inert");
    nextRelease();
    expect(host).not.toHaveAttribute("inert");
  });
});

describe("modal-inert - Drawer 遮罩豁免", () => {
  it("body 直接子节点上的 drawer-overlay 与包含它的宿主不被 inert", async () => {
    const { acquireModalInert } = await freshModule();
    const host = appendHost();
    const overlay = document.createElement("div");
    overlay.dataset.slot = "drawer-overlay";
    document.body.appendChild(overlay);
    const wrapper = document.createElement("div");
    const nestedOverlay = document.createElement("div");
    nestedOverlay.dataset.slot = "drawer-overlay";
    wrapper.appendChild(nestedOverlay);
    document.body.appendChild(wrapper);

    const release = acquireModalInert();
    flush();

    expect(host).toHaveAttribute("inert");
    expect(overlay).not.toHaveAttribute("inert");
    expect(wrapper).not.toHaveAttribute("inert");

    release();
    overlay.remove();
    wrapper.remove();
  });
});

describe("modal-inert - 宿主节点筛选", () => {
  it("普通 body 子节点全部设为 inert，释放后移除", async () => {
    const { acquireModalInert } = await freshModule();
    const first = appendHost();
    const second = document.createElement("section");
    document.body.appendChild(second);

    const release = acquireModalInert();
    expect(first).toHaveAttribute("inert");
    expect(second).toHaveAttribute("inert");

    release();
    expect(first).not.toHaveAttribute("inert");
    expect(second).not.toHaveAttribute("inert");
  });

  it("包含浮层内容的 Portal 宿主与浮层节点本身都保持可交互", async () => {
    const { acquireModalInert } = await freshModule();
    const normalHost = appendHost();
    const portalHost = document.createElement("div");
    portalHost.setAttribute("data-slot", "dialog-portal");
    const portalInner = document.createElement("div");
    portalInner.setAttribute("data-slot", "dialog-content");
    portalHost.appendChild(portalInner);
    document.body.appendChild(portalHost);
    // 有的浮层直接 Portal 到 body，body 子节点自身即浮层内容。
    const directFloating = document.createElement("div");
    directFloating.setAttribute("data-slot", "popover-content");
    document.body.appendChild(directFloating);

    const release = acquireModalInert();
    expect(normalHost).toHaveAttribute("inert");
    expect(portalHost).not.toHaveAttribute("inert");
    expect(directFloating).not.toHaveAttribute("inert");

    release();
    expect(normalHost).not.toHaveAttribute("inert");
    expect(portalHost).not.toHaveAttribute("inert");
    expect(directFloating).not.toHaveAttribute("inert");
  });

  it("Toaster 的宿主节点不会被 inert，普通宿主仍会被 inert", async () => {
    const { acquireModalInert } = await freshModule();
    const normalHost = appendHost();
    const toasterHost = document.createElement("div");
    toasterHost.setAttribute("data-slot", "toaster");
    document.body.appendChild(toasterHost);

    const release = acquireModalInert();
    expect(normalHost).toHaveAttribute("inert");
    expect(toasterHost).not.toHaveAttribute("inert");

    release();
    expect(normalHost).not.toHaveAttribute("inert");
    expect(toasterHost).not.toHaveAttribute("inert");
  });

  it("原本已带 inert 的节点保持 inert，释放时不会被误移除", async () => {
    const { acquireModalInert } = await freshModule();
    const preInert = appendHost();
    preInert.setAttribute("inert", "");
    const normalHost = appendHost();

    const release = acquireModalInert();
    expect(preInert).toHaveAttribute("inert");
    expect(normalHost).toHaveAttribute("inert");

    release();
    expect(preInert).toHaveAttribute("inert");
    expect(normalHost).not.toHaveAttribute("inert");
  });
});

describe("modal-inert - 引用计数与幂等释放", () => {
  it("嵌套 acquire 时内层释放不恢复背景，最后一层释放才移除 inert", async () => {
    const { acquireModalInert } = await freshModule();
    const host = appendHost();
    const releaseOuter = acquireModalInert();
    // 外层打开期间新增的宿主节点，在内层模态 acquire 时也应被覆盖。
    const lateHost = appendHost();

    const releaseInner = acquireModalInert();
    expect(host).toHaveAttribute("inert");
    expect(lateHost).toHaveAttribute("inert");

    releaseOuter();
    expect(host).toHaveAttribute("inert");
    expect(lateHost).toHaveAttribute("inert");

    releaseInner();
    expect(host).not.toHaveAttribute("inert");
    expect(lateHost).not.toHaveAttribute("inert");
  });

  it("重复调用同一个释放函数是幂等的，不会误释放后续的新锁", async () => {
    const { acquireModalInert } = await freshModule();
    const host = appendHost();

    const firstRelease = acquireModalInert();
    firstRelease();
    expect(host).not.toHaveAttribute("inert");

    const secondRelease = acquireModalInert();
    expect(host).toHaveAttribute("inert");
    // 过期释放函数再次调用必须无操作，否则会把第二层锁提前解开。
    firstRelease();
    expect(host).toHaveAttribute("inert");

    secondRelease();
    expect(host).not.toHaveAttribute("inert");
  });

  it("嵌套场景下重复释放外层不会提前解开内层锁", async () => {
    const { acquireModalInert } = await freshModule();
    const host = appendHost();
    const releaseOuter = acquireModalInert();
    const releaseInner = acquireModalInert();

    releaseOuter();
    releaseOuter();
    expect(host).toHaveAttribute("inert");

    releaseInner();
    expect(host).not.toHaveAttribute("inert");
  });
});

describe("modal-inert - useModalInert", () => {
  it("active 为 false 时不 inert，切换 true 持锁，切回 false 或卸载 owner 时释放", async () => {
    const { useModalInert } = await freshModule();
    const host = appendHost();
    const [active, setActive] = createSignal(false);
    const dispose = createRoot((disposeRoot) => {
      useModalInert(active);
      return disposeRoot;
    });

    flush();
    expect(host).not.toHaveAttribute("inert");

    setActive(true);
    flush();
    expect(host).toHaveAttribute("inert");

    setActive(false);
    flush();
    expect(host).not.toHaveAttribute("inert");

    // 重新激活后不手动停用，直接卸载 owner：cleanup 必须释放 inert。
    setActive(true);
    flush();
    expect(host).toHaveAttribute("inert");
    dispose();
    flush();
    expect(host).not.toHaveAttribute("inert");
  });

  it("两个 useModalInert 同时持锁时按引用计数释放", async () => {
    const { useModalInert } = await freshModule();
    const host = appendHost();
    const [firstActive] = createSignal(true);
    const [secondActive] = createSignal(true);
    const disposeFirst = createRoot((disposeRoot) => {
      useModalInert(firstActive);
      return disposeRoot;
    });
    const disposeSecond = createRoot((disposeRoot) => {
      useModalInert(secondActive);
      return disposeRoot;
    });

    flush();
    expect(host).toHaveAttribute("inert");

    disposeFirst();
    flush();
    expect(host).toHaveAttribute("inert");

    disposeSecond();
    flush();
    expect(host).not.toHaveAttribute("inert");
  });
});
