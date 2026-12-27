import { render } from "@solidjs/testing-library";
import { createRoot, createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

const { useHeadMock } = vi.hoisted(() => ({ useHeadMock: vi.fn() }));

vi.mock("@solidjs/web", async (importOriginal) => ({
  ...(await importOriginal()),
  useHead: useHeadMock,
}));
import ImagePreload, {
  getImagePreloadHead,
} from "~/components/image/ImagePreload";

/**
 * ImagePreload 只做一件事：把 `<link rel="preload" as="image">` 通过 Portal
 * 注入 document.head，并用 `data-img-key` 去重。
 */
function links() {
  return document.head.querySelectorAll("link[rel='preload'][as='image']");
}

afterEach(() => {
  for (const link of Array.from(links())) link.remove();
  useHeadMock.mockClear();
});

describe("ImagePreload", () => {
  it("imgAttributes 引用变化但 preload 字段不变时不重建 link", () => {
    const attributes = (): {
      src: string;
      srcSet: undefined;
      sizes: undefined;
      crossorigin: undefined;
      referrerpolicy: undefined;
      fetchpriority: undefined;
    } => ({
      src: "https://example.com/stable.png",
      srcSet: undefined,
      sizes: undefined,
      crossorigin: undefined,
      referrerpolicy: undefined,
      fetchpriority: undefined,
    });
    const [attrs, setAttrs] = createSignal(attributes());
    render(() => <ImagePreload imgAttributes={attrs()} />);
    flush();

    const first = links()[links().length - 1]!;
    setAttrs(attributes());
    flush();

    expect(links()[links().length - 1]).toBe(first);
  });

  it("客户端返回 document.head", () => {
    expect(getImagePreloadHead()).toBe(document.head);
  });

  it("src 为空且无 srcset 时不写 href", () => {
    render(() => (
      <ImagePreload
        imgAttributes={{
          src: "",
          srcSet: undefined,
          sizes: undefined,
          crossorigin: undefined,
          referrerpolicy: undefined,
          fetchpriority: undefined,
        }}
      />
    ));
    flush();

    const link = links()[links().length - 1]!;
    expect(link.hasAttribute("href")).toBe(false);
    expect(link.hasAttribute("imagesrcset")).toBe(false);
  });

  it("注入 preload link，带 imagesrcset 时不设置 href（遵从 spec）", () => {
    render(() => (
      <ImagePreload
        imgAttributes={{
          src: "https://example.com/a.png",
          srcSet: "https://example.com/a-100.png 100w",
          sizes: "100vw",
          crossorigin: "anonymous",
          referrerpolicy: "no-referrer",
          fetchpriority: "high",
        }}
      />
    ));
    flush();
    const link = links()[links().length - 1]!;

    expect(link.getAttribute("as")).toBe("image");
    flush();
    expect(link.hasAttribute("href")).toBe(false);
    flush();
    expect(link.getAttribute("imagesrcset")).toBe(
      "https://example.com/a-100.png 100w",
    );
    flush();
    expect(link.getAttribute("imagesizes")).toBe("100vw");
    flush();
    expect(link.getAttribute("crossorigin")).toBe("anonymous");
    flush();
    expect(link.getAttribute("referrerpolicy")).toBe("no-referrer");
    flush();
    expect(link.getAttribute("fetchpriority")).toBe("high");
  });

  it("没有 srcSet 时把 href 指向 src", () => {
    render(() => (
      <ImagePreload
        imgAttributes={{
          src: "https://example.com/b.png",
          srcSet: undefined,
          sizes: undefined,
          crossorigin: undefined,
          referrerpolicy: undefined,
          fetchpriority: undefined,
        }}
      />
    ));
    flush();
    const link = links()[links().length - 1]!;

    expect(link.getAttribute("href")).toBe("https://example.com/b.png");
    flush();
    expect(link.hasAttribute("imagesrcset")).toBe(false);
  });

  it("src 变化时移除旧 link，head 不残留旧图 preload", () => {
    const [src, setSrc] = createSignal("https://example.com/old.png");

    render(() => (
      <ImagePreload
        imgAttributes={{
          src: src(),
          srcSet: undefined,
          sizes: undefined,
          crossorigin: undefined,
          referrerpolicy: undefined,
          fetchpriority: undefined,
        }}
      />
    ));
    flush();

    expect(
      document.head.querySelector('link[data-img-key*="old.png"]'),
    ).not.toBeNull();

    setSrc("https://example.com/new.png");
    flush();

    expect(
      document.head.querySelector('link[data-img-key*="old.png"]'),
    ).toBeNull();
    expect(
      document.head.querySelector('link[data-img-key*="new.png"]'),
    ).not.toBeNull();
  });

  it("SSR 没有 document 时返回 null 而不是抛 ReferenceError", () => {
    const originalDocument = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: undefined,
    });
    try {
      // SSR 没有 head 可挂载；旧实现在 <Portal mount={document.head}>
      // 的属性求值处直接抛 ReferenceError。
      flush();
      expect(getImagePreloadHead()).toBeUndefined();
      createRoot((dispose) => {
        flush();
        expect(() =>
          ImagePreload({
            imgAttributes: {
              src: "https://example.com/ssr.png",
              srcSet: undefined,
              sizes: undefined,
              crossorigin: undefined,
              referrerpolicy: undefined,
              fetchpriority: undefined,
            },
          }),
        ).not.toThrow();
        dispose();
      });
    } finally {
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: originalDocument,
      });
    }
  });

  it("相同 key 已存在时跳过注入（SSR hydrate 场景）", () => {
    const attributes = {
      src: "https://example.com/dup.png",
      srcSet: undefined,
      sizes: undefined,
      crossorigin: undefined,
      referrerpolicy: undefined,
      fetchpriority: undefined,
    };
    render(() => <ImagePreload imgAttributes={attributes} />);
    const count = links().length;

    render(() => <ImagePreload imgAttributes={attributes} />);

    flush();

    expect(links().length).toBe(count);
  });

  it("多个实例共享同 key 的 preload link，全部卸载后才移除", () => {
    const attributes = {
      src: "https://example.com/shared.png",
      srcSet: undefined,
      sizes: undefined,
      crossorigin: undefined,
      referrerpolicy: undefined,
      fetchpriority: undefined,
    };
    const first = render(() => <ImagePreload imgAttributes={attributes} />);
    flush();
    const second = render(() => <ImagePreload imgAttributes={attributes} />);
    flush();

    expect(links().length).toBe(1);

    first.unmount();
    flush();
    expect(links().length).toBe(1);

    second.unmount();
    flush();
    expect(links().length).toBe(0);
  });

  it("crossorigin 等 preload 属性变化时更新 link", () => {
    const [crossorigin, setCrossorigin] = createSignal<
      "anonymous" | "use-credentials"
    >("anonymous");
    render(() => (
      <ImagePreload
        imgAttributes={{
          src: "https://example.com/attr.png",
          srcSet: undefined,
          sizes: undefined,
          crossorigin: crossorigin(),
          referrerpolicy: undefined,
          fetchpriority: "high",
        }}
      />
    ));
    flush();
    expect(links()[0]?.getAttribute("crossorigin")).toBe("anonymous");

    setCrossorigin("use-credentials");
    flush();

    expect(links().length).toBe(1);
    expect(links()[0]?.getAttribute("crossorigin")).toBe("use-credentials");
    expect(links()[0]?.getAttribute("fetchpriority")).toBe("high");
  });

  it("已存在但非本实例创建的 link 不会被卸载清理", () => {
    const attributes = {
      src: "https://example.com/preexisting.png",
      srcSet: undefined,
      sizes: undefined,
      crossorigin: undefined,
      referrerpolicy: undefined,
      fetchpriority: undefined,
    };
    const seed = render(() => <ImagePreload imgAttributes={attributes} />);
    flush();
    const clone = links()[0]!.cloneNode(true) as HTMLLinkElement;
    seed.unmount();
    flush();
    document.head.appendChild(clone);

    const view = render(() => <ImagePreload imgAttributes={attributes} />);
    flush();
    expect(links().length).toBe(1);
    expect(links()[0]).toBe(clone);

    view.unmount();
    flush();
    expect(links().length).toBe(1);
    expect(clone.isConnected).toBe(true);
    clone.remove();
  });
});
