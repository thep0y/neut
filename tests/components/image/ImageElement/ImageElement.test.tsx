import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import ImageElement from "~/components/image/ImageElement";
import type { ImageElementProps } from "~/components/image/ImageElement";
import { flush } from "solid-js";

/**
 * ImageElement 只做一件事：渲染原生 `<img>` 并把 ref / onLoad / onError
 * 桥接给上层。这里单独验证桥接契约（配置解析与 placeholder 逻辑在别处测）。
 */
/** handleLoading 走 img.decode().then(...)，等一轮微任务 */
async function flushDecode() {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function renderElement(overrides: Partial<ImageElementProps> = {}) {
  const props = {
    src: "https://example.com/a.png",
    alt: "示例",
    width: undefined,
    height: undefined,
    unoptimized: false,
    placeholder: "empty" as const,
    setBlurComplete: vi.fn(),
    setShowAltText: vi.fn(),
    sizesInput: undefined,
    ...overrides,
  } as ImageElementProps;

  const view = render(() => <ImageElement {...props} />);
  const img = () => view.container.querySelector("img") as HTMLImageElement;
  return { ...view, img, props };
}

describe("ImageElement - 渲染", () => {
  it("渲染 img 并带上 src / alt / data-nimg", () => {
    const { img } = renderElement();

    flush();

    expect(img().tagName).toBe("IMG");
    flush();
    expect(img().getAttribute("src")).toBe("https://example.com/a.png");
    flush();
    expect(img().getAttribute("alt")).toBe("示例");
    flush();
    expect(img().getAttribute("data-nimg")).toBe("1");
  });

  it("默认 decoding=async，且可覆盖", () => {
    flush();
    expect(renderElement().img().getAttribute("decoding")).toBe("async");
    flush();
    expect(
      renderElement({ decoding: "sync" }).img().getAttribute("decoding"),
    ).toBe("sync");
  });

  it("decoding 显式 undefined 时仍按 async", () => {
    flush();

    expect(
      renderElement({ decoding: undefined }).img().getAttribute("decoding"),
    ).toBe("async");
  });

  it("fill 模式把 data-nimg 标成 fill", () => {
    flush();
    expect(renderElement({ fill: true }).img().getAttribute("data-nimg")).toBe(
      "fill",
    );
  });

  it("分开渲染 width/height/loading/sizes/srcset", () => {
    const { img } = renderElement({
      width: 100,
      height: 50,
      loading: "lazy",
      sizes: "100vw",
      srcSet: "/a-100.png 100w",
    });

    flush();

    expect(img().getAttribute("width")).toBe("100");
    flush();
    expect(img().getAttribute("height")).toBe("50");
    flush();
    expect(img().getAttribute("loading")).toBe("lazy");
    flush();
    expect(img().getAttribute("sizes")).toBe("100vw");
    flush();
    expect(img().getAttribute("srcset")).toBe("/a-100.png 100w");
  });

  it("合并外部 class / classList / style", () => {
    const { img } = renderElement({
      class: ["my-img", { "is-round": true }],
      style: { "border-radius": "4px" },
    });

    flush();

    expect(img().className).toContain("my-img");
    flush();
    expect(img().className).toContain("is-round");
    flush();
    expect(img().style.borderRadius).toBe("4px");
  });

  it("其余属性透传到原生 img", () => {
    const { img } = renderElement({
      crossOrigin: "anonymous",
      referrerPolicy: "no-referrer",
    } as Partial<ImageElementProps>);

    flush();

    expect(img().getAttribute("crossorigin")).toBe("anonymous");
    flush();
    expect(img().getAttribute("referrerpolicy")).toBe("no-referrer");
  });
});

describe("ImageElement - ref 桥接", () => {
  it("挂载时把 img 节点透传给调用方的 ref", () => {
    const ref = vi.fn();
    const { img } = renderElement({ ref });

    flush();

    expect(ref).toHaveBeenCalledWith(img());
  });

  it("图片在挂载前已加载完成（cached）时补一次 handleLoading", async () => {
    // 显式模拟 cached：jsdom 不同版本的 complete 默认值不一致，不能依赖它。
    const descriptor = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "complete",
    );
    const naturalWidthDescriptor = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "naturalWidth",
    );
    Object.defineProperty(HTMLImageElement.prototype, "complete", {
      configurable: true,
      get: () => true,
    });
    Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", {
      configurable: true,
      get: () => 100,
    });
    try {
      const onLoad = vi.fn();
      const setBlurComplete = vi.fn();
      renderElement({ onLoad, setBlurComplete, placeholder: "blur" });

      await flushDecode();

      flush();

      expect(onLoad).toHaveBeenCalledTimes(1);
      flush();
      expect(setBlurComplete).toHaveBeenCalledWith(true);
    } finally {
      if (descriptor) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          "complete",
          descriptor,
        );
      } else {
        delete (HTMLImageElement.prototype as { complete?: boolean }).complete;
      }
      if (naturalWidthDescriptor) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          "naturalWidth",
          naturalWidthDescriptor,
        );
      } else {
        delete (HTMLImageElement.prototype as { naturalWidth?: number })
          .naturalWidth;
      }
    }
  });

  it("complete 为 true 但 naturalWidth 为 0 的失败缓存不触发 onLoad", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "complete",
    );
    const naturalWidthDescriptor = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "naturalWidth",
    );
    Object.defineProperty(HTMLImageElement.prototype, "complete", {
      configurable: true,
      get: () => true,
    });
    Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", {
      configurable: true,
      get: () => 0,
    });
    try {
      const onLoad = vi.fn();
      renderElement({ onLoad });

      await flushDecode();
      flush();

      expect(onLoad).not.toHaveBeenCalled();
    } finally {
      if (descriptor) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          "complete",
          descriptor,
        );
      } else {
        delete (HTMLImageElement.prototype as { complete?: boolean }).complete;
      }
      if (naturalWidthDescriptor) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          "naturalWidth",
          naturalWidthDescriptor,
        );
      } else {
        delete (HTMLImageElement.prototype as { naturalWidth?: number })
          .naturalWidth;
      }
    }
  });

  it("没有 onError 时不重置 src（不需要 Safari 的补触发技巧）", () => {
    const { img } = renderElement();
    const before = img().getAttribute("src");

    flush();

    expect(img().getAttribute("src")).toBe(before);
  });

  it("有 onError 时在挂载阶段重新赋 src 以补触发错误事件", () => {
    const onError = vi.fn();
    const { img } = renderElement({ onError });

    flush();

    expect(img().getAttribute("src")).toBe("https://example.com/a.png");
  });
});

describe("ImageElement - 开发环境警告", () => {
  it("缺少 src 时打印中文错误（DEV 检查）", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    renderElement({ src: undefined as unknown as string });

    flush();

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('缺少必填属性 "src"'),
      expect.anything(),
    );
    error.mockRestore();
  });

  it("缺少 alt 时打印中文错误（DEV 检查）", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    renderElement({ alt: undefined });

    flush();

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('缺少必填属性 "alt"'),
    );
    error.mockRestore();
  });

  it("src 与 alt 都齐全时不打印错误", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    renderElement();

    flush();

    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("ImageElement - onLoad / onError 事件", () => {
  it("load 事件走 handleLoading：回调 onLoad 并标记 blur 完成", async () => {
    const onLoad = vi.fn();
    const setBlurComplete = vi.fn();
    const { img } = renderElement({
      onLoad,
      setBlurComplete,
      placeholder: "blur",
    });
    // 同一张图只处理一次，先让"挂载即 cached"那一次走完
    await flushDecode();
    onLoad.mockClear();
    setBlurComplete.mockClear();
    img().removeAttribute("data-loaded-src");

    fireEvent.load(img());
    await flushDecode();

    flush();

    expect(onLoad).toHaveBeenCalledTimes(1);
    flush();
    expect(setBlurComplete).toHaveBeenCalledWith(true);
  });

  it("error 事件显示 alt 文本，并且非 empty placeholder 时结束 blur", () => {
    const setShowAltText = vi.fn();
    const setBlurComplete = vi.fn();
    const { img } = renderElement({
      placeholder: "blur",
      setShowAltText,
      setBlurComplete,
    });

    fireEvent.error(img());

    flush();

    expect(setShowAltText).toHaveBeenCalledWith(true);
    flush();
    expect(setBlurComplete).toHaveBeenCalledWith(true);
  });

  it("placeholder=empty 时 error 不触发 blur 完成", () => {
    const setBlurComplete = vi.fn();
    const { img } = renderElement({ placeholder: "empty", setBlurComplete });

    fireEvent.error(img());

    flush();

    expect(setBlurComplete).not.toHaveBeenCalled();
  });

  it("error 事件把原始事件转给调用方的 onError", () => {
    const onError = vi.fn();
    const { img } = renderElement({ onError });

    fireEvent.error(img());

    flush();

    expect(onError).toHaveBeenCalledTimes(1);
    flush();
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Event);
  });

  it("没有 onError 时 error 事件不报错", () => {
    const { img } = renderElement();

    flush();

    expect(() => fireEvent.error(img())).not.toThrow();
  });
});

describe("ImageElement - 未缓存图片（complete=false）", () => {
  it("complete=false 时挂载阶段不触发 onLoad，等真实 load 事件", async () => {
    // jsdom 里 img.complete 恒为 true（等价于 cached），
    // 这里显式改写成 false 来覆盖"图片还没加载完"的那一侧：
    // 此时不应在挂载时补一次 handleLoading，而应等浏览器的 load 事件
    const onLoad = vi.fn();
    const descriptor = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "complete",
    );
    Object.defineProperty(HTMLImageElement.prototype, "complete", {
      configurable: true,
      get: () => false,
    });
    try {
      const { img } = renderElement({ onLoad });
      await flushDecode();

      // 挂载阶段没有补触发
      flush();
      expect(onLoad).not.toHaveBeenCalled();

      // 真实 load 事件到达后才回调
      img().removeAttribute("data-loaded-src");
      fireEvent.load(img());
      await flushDecode();
      flush();
      expect(onLoad).toHaveBeenCalledTimes(1);
    } finally {
      if (descriptor) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          "complete",
          descriptor,
        );
      }
    }
  });
});

describe("ImageElement - 绑定式 onError（回归）", () => {
  it("onError 传 bound 形式时按 (data, event) 调用，而不是被静默丢弃", () => {
    // 此前实现用 `typeof onError !== "function"` 直接 return，会把
    // Solid 的 bound handler（`[handler, data]`）静默丢掉：既不报错也不回调。
    const handler = vi.fn();
    const { img } = renderElement({ onError: [handler, { id: 7 }] });

    fireEvent.error(img());

    flush();

    expect(handler).toHaveBeenCalledTimes(1);
    flush();
    expect(handler.mock.calls[0][0]).toEqual({ id: 7 });
    flush();
    expect(handler.mock.calls[0][1]).toBeInstanceOf(Event);
  });

  it("onError 传函数时直接调用，事件作为唯一参数", () => {
    const handler = vi.fn();
    const { img } = renderElement({ onError: handler });

    fireEvent.error(img());

    flush();

    expect(handler).toHaveBeenCalledTimes(1);
    flush();
    expect(handler.mock.calls[0][0]).toBeInstanceOf(Event);
  });
});
