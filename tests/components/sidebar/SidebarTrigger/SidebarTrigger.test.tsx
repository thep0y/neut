import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { SidebarTrigger } from "~/components/sidebar/SidebarTrigger/SidebarTrigger";
import { SidebarProvider } from "~/components/sidebar/SidebarProvider/SidebarProvider";
import { flush } from "solid-js";

function clearCookies() {
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    if (name) {
      // biome-ignore lint/suspicious/noDocumentCookie: 测试需要真实读写 cookie（jsdom 支持）
      document.cookie = `${name}=; path=/; max-age=0`;
    }
  }
}

function trigger(): HTMLButtonElement {
  return document.querySelector(
    '[data-slot="sidebar-trigger"]',
  ) as HTMLButtonElement;
}

describe("SidebarTrigger", () => {
  it("渲染为带侧边栏语义的按钮，sr-only 文本来自 aria-label", () => {
    render(() => (
      <SidebarProvider>
        <SidebarTrigger aria-label="切换侧边栏" />
      </SidebarProvider>
    ));

    flush();
    expect(trigger().tagName).toBe("BUTTON");
    flush();
    expect(trigger()).toHaveAttribute("data-sidebar", "trigger");
    flush();
    expect(trigger()).toHaveAccessibleName("切换侧边栏");
  });

  it("没有 aria-label 时使用默认可访问名", () => {
    render(() => (
      <SidebarProvider>
        <SidebarTrigger />
      </SidebarProvider>
    ));
    flush();

    expect(trigger()).toHaveAccessibleName("Toggle sidebar");
  });

  it("展开时显示 PanelLeft 图标", () => {
    render(() => (
      <SidebarProvider>
        <SidebarTrigger aria-label="切换" />
      </SidebarProvider>
    ));

    flush();

    expect(trigger().querySelector("svg")).toHaveClass("lucide-panel-left");
  });

  it("折叠时显示 PanelRight 图标", () => {
    render(() => (
      <SidebarProvider defaultOpen={false}>
        <SidebarTrigger aria-label="切换" />
      </SidebarProvider>
    ));

    flush();

    expect(trigger().querySelector("svg")).toHaveClass("lucide-panel-right");
  });

  it("点击先调用用户 onClick，再切换侧边栏", () => {
    const onClick = vi.fn();
    render(() => (
      <SidebarProvider>
        <SidebarTrigger aria-label="切换" onClick={onClick} />
      </SidebarProvider>
    ));

    flush();

    expect(document.cookie).not.toContain("sidebar_state=false");

    fireEvent.click(trigger());

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(document.cookie).toContain("sidebar_state=false");

    clearCookies();
  });

  it("移动端图标跟随 openMobile 状态", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        media: "(max-width: 767px)",
        addEventListener: () => {},
        removeEventListener: () => {},
      })),
    );
    render(() => (
      <SidebarProvider>
        <SidebarTrigger aria-label="切换" />
      </SidebarProvider>
    ));
    flush();
    expect(trigger().querySelector("svg")).toHaveClass("lucide-panel-right");

    fireEvent.click(trigger());
    flush();
    expect(trigger().querySelector("svg")).toHaveClass("lucide-panel-left");

    fireEvent.click(trigger());
    flush();
    expect(trigger().querySelector("svg")).toHaveClass("lucide-panel-right");
    vi.unstubAllGlobals();
  });

  it("用户 onClick preventDefault 时取消侧边栏切换", () => {
    render(() => (
      <SidebarProvider>
        <SidebarTrigger
          aria-label="切换"
          onClick={(event: MouseEvent) => event.preventDefault()}
        />
      </SidebarProvider>
    ));

    flush();

    expect(document.cookie).not.toContain("sidebar_state=false");

    fireEvent.click(trigger());

    flush();

    expect(document.cookie).not.toContain("sidebar_state=false");

    clearCookies();
  });

  it("class 与 classList 参与合并", () => {
    render(() => (
      <SidebarProvider>
        <SidebarTrigger
          aria-label="切换"
          class={["text-red-500", { "keep-me": true, "drop-me": false }]}
        />
      </SidebarProvider>
    ));

    flush();

    expect(trigger()).toHaveClass("text-red-500");
    flush();
    expect(trigger()).toHaveClass("keep-me");
    flush();
    expect(trigger()).not.toHaveClass("drop-me");
  });
});
