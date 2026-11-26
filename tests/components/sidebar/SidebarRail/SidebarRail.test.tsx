import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SidebarRail } from "~/components/sidebar/SidebarRail/SidebarRail";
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

function rail(): HTMLButtonElement {
  return document.querySelector(
    '[data-slot="sidebar-rail"]',
  ) as HTMLButtonElement;
}

describe("SidebarRail", () => {
  it("渲染为不可 Tab 聚焦的切换按钮", () => {
    render(() => (
      <SidebarProvider>
        <SidebarRail />
      </SidebarProvider>
    ));

    flush();

    expect(rail().tagName).toBe("BUTTON");
    flush();
    expect(rail()).toHaveAttribute("data-sidebar", "rail");
    flush();
    expect(rail()).toHaveAttribute("aria-label", "Toggle Sidebar");
    flush();
    expect(rail()).toHaveAttribute("title", "Toggle Sidebar");
    flush();
    expect(rail()).toHaveAttribute("tabindex", "-1");
  });

  it("点击切换侧边栏并写 cookie", () => {
    render(() => (
      <SidebarProvider>
        <SidebarRail />
      </SidebarProvider>
    ));

    fireEvent.click(rail());

    flush();

    expect(document.cookie).toContain("sidebar_state=false");

    clearCookies();
  });

  it("class 与 classList 参与合并", () => {
    render(() => (
      <SidebarProvider>
        <SidebarRail class={["w-6", { "keep-me": true, "drop-me": false }]} />
      </SidebarProvider>
    ));

    flush();

    expect(rail()).toHaveClass("absolute", "inset-y-0", "hidden", "w-6");
    flush();
    expect(rail()).toHaveClass("keep-me");
    flush();
    expect(rail()).not.toHaveClass("drop-me");
  });
});
