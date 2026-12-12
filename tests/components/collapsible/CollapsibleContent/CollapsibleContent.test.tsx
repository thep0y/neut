import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Collapsible } from "~/components/collapsible/Collapsible/Collapsible";
import { CollapsibleContent } from "~/components/collapsible/CollapsibleContent/CollapsibleContent";

/**
 * CollapsibleContent：关闭时**不渲染**（`Show`），打开时才挂载内容。
 */
function renderContent(
  rootProps: Record<string, unknown> = {},
  contentProps: Record<string, unknown> = {},
) {
  const view = render(() => (
    <Collapsible {...rootProps}>
      <CollapsibleContent {...contentProps}>正文</CollapsibleContent>
    </Collapsible>
  ));
  const content = () =>
    view.container.querySelector<HTMLElement>(
      '[data-slot="collapsible-content"]',
    );
  return { ...view, content };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("CollapsibleContent - 挂载与卸载", () => {
  it("默认关闭时不渲染内容", () => {
    const { content } = renderContent();

    flush();

    expect(content()).toBeNull();
  });

  it("defaultOpen 打开时渲染 div[data-slot=collapsible-content] 与 children", () => {
    const { content } = renderContent({ defaultOpen: true });

    flush();

    expect(content()).not.toBeNull();
    flush();
    expect(content()?.tagName).toBe("DIV");
    flush();
    expect(content()?.textContent).toBe("正文");
  });

  it("受控 open 变化时挂载 / 卸载", () => {
    const [open, setOpen] = createSignal(false);
    const view = render(() => (
      <Collapsible open={open()}>
        <CollapsibleContent>正文</CollapsibleContent>
      </Collapsible>
    ));
    const content = () =>
      view.container.querySelector<HTMLElement>(
        '[data-slot="collapsible-content"]',
      );

    flush();

    expect(content()).toBeNull();

    setOpen(true);
    flush();
    expect(content()).not.toBeNull();

    setOpen(false);
    flush();
    // 没有自定义 CSS 动画时立即卸载，不为不存在的退场等待 300ms。
    expect(content()).toBeNull();
  });
});

describe("CollapsibleContent - 自定义退场动画", () => {
  it("有 CSS animation 时保留 DOM，animationend 后卸载", () => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      animationName: "collapse-out",
      animationDuration: "0.2s",
      animationDelay: "0s",
    } as CSSStyleDeclaration);
    const [open, setOpen] = createSignal(true);
    const view = render(() => (
      <Collapsible open={open()}>
        <CollapsibleContent>正文</CollapsibleContent>
      </Collapsible>
    ));
    const content = () =>
      view.container.querySelector<HTMLElement>(
        '[data-slot="collapsible-content"]',
      );

    flush();
    setOpen(false);
    flush();
    expect(content()).not.toBeNull();
    expect(content()).toHaveAttribute("data-state", "closed");

    content()!.dispatchEvent(new Event("animationend", { bubbles: true }));
    flush();
    expect(content()).toBeNull();
  });
});

describe("CollapsibleContent - 属性透传", () => {
  it("合并 class / classList", () => {
    const { content } = renderContent(
      { defaultOpen: true },
      { class: ["my-content", { "is-open": true }] },
    );

    flush();

    expect(content()?.className).toContain("my-content");
    flush();
    expect(content()?.className).toContain("is-open");
  });

  it("内部 id 不可被调用方覆盖，其余属性与 children 透传", () => {
    const { content, container } = renderContent(
      { defaultOpen: true },
      { id: "body", "data-custom": "yes" },
    );

    flush();

    expect(content()?.id).toMatch(/^collapsible-content-/);
    expect(content()?.id).not.toBe("body");
    flush();
    expect(content()?.getAttribute("data-custom")).toBe("yes");
    flush();
    expect(container.textContent).toContain("正文");
  });
});

describe("CollapsibleContent - keepMounted", () => {
  it("根上 keepMounted 时关闭仍保留 DOM 并写 hidden", () => {
    const { content } = renderContent({ keepMounted: true });

    flush();

    const el = content();
    expect(el).not.toBeNull();
    flush();
    expect(el?.hasAttribute("hidden")).toBe(true);
    flush();
    expect(el).toHaveTextContent("正文");
  });

  it("条目级 keepMounted 覆盖根默认值", () => {
    const { content } = renderContent(
      { keepMounted: true },
      { keepMounted: false },
    );

    flush();

    expect(content()).toBeNull();

    const { content: mounted } = renderContent(
      { keepMounted: false },
      { keepMounted: true },
    );

    flush();

    expect(mounted()).not.toBeNull();
  });

  it("打开时移除 hidden", () => {
    const [open, setOpen] = createSignal(false);
    const view = render(() => (
      <Collapsible open={open()} keepMounted>
        <CollapsibleContent>正文</CollapsibleContent>
      </Collapsible>
    ));
    const content = () =>
      view.container.querySelector<HTMLElement>(
        '[data-slot="collapsible-content"]',
      );

    flush();
    expect(content()?.hasAttribute("hidden")).toBe(true);

    setOpen(true);

    flush();
    expect(content()?.hasAttribute("hidden")).toBe(false);
  });
});
