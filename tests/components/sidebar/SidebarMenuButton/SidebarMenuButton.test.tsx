import { fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it } from "vitest";
import { SidebarMenuButton } from "~/components/sidebar/SidebarMenuButton/SidebarMenuButton";
import { SidebarProvider } from "~/components/sidebar/SidebarProvider/SidebarProvider";
import type { SidebarProviderProps } from "~/components/sidebar/SidebarProvider/SidebarProvider.types";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";

/**
 * SidebarMenuButton 有两条渲染路径：
 * - 没有 `tooltip`：直接渲染多态元素（默认 button），带上 classList；
 * - 有 `tooltip`：包一层 Tooltip，把按钮渲染成 TooltipTrigger，并让
 *   TooltipContent 在"侧边栏折叠（且非移动端）"时才可见（`hidden` 属性）。
 *
 * 两条路径都必须把 `classList` 传下去：tooltip 路径曾经漏传，导致该路径下
 * classList 被静默丢弃（已修，下方有回归用例）。
 */
function menuButton(): HTMLElement {
  return document.querySelector(
    '[data-slot="sidebar-menu-button"]',
  ) as HTMLElement;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 30));

function renderButton(
  content: () => JSX.Element,
  providerProps: SidebarProviderProps = {},
) {
  return render(() => (
    <SidebarProvider {...providerProps}>{content()}</SidebarProvider>
  ));
}

afterEach(() => {});

describe("SidebarMenuButton - 无 tooltip", () => {
  it("默认渲染为 button，size=md 且未激活时不输出 data-active", () => {
    renderButton(() => <SidebarMenuButton>项目</SidebarMenuButton>);

    flush();

    expect(menuButton().tagName).toBe("BUTTON");
    expect(menuButton()).toHaveAttribute("type", "button");
    flush();
    expect(menuButton()).toHaveAttribute("data-sidebar", "menu-button");
    flush();
    expect(menuButton()).toHaveAttribute("data-size", "md");
    flush();
    expect(menuButton()).not.toHaveAttribute("data-active");
    flush();
    expect(menuButton()).toHaveClass("h-8", "text-sm");
  });

  it("variant/size/isActive 显式 undefined 时仍按默认值", () => {
    renderButton(() => (
      <SidebarMenuButton
        variant={undefined}
        size={undefined}
        isActive={undefined}
      >
        项目
      </SidebarMenuButton>
    ));
    flush();

    expect(menuButton()).toHaveAttribute("data-size", "md");
    expect(menuButton()).not.toHaveAttribute("data-active");
    expect(menuButton()).toHaveClass("h-8", "text-sm");
  });

  it("isActive 为 true 时输出 presence 形式的 data-active", () => {
    renderButton(() => <SidebarMenuButton isActive>项目</SidebarMenuButton>);

    flush();

    expect(menuButton()).toHaveAttribute("data-active", "");
  });

  it("variant=outline 应用描边变体样式", () => {
    renderButton(() => (
      <SidebarMenuButton variant="outline">项目</SidebarMenuButton>
    ));

    flush();

    expect(menuButton()).toHaveClass(
      "shadow-[0_0_0_1px_var(--sidebar-border)]",
    );
  });

  it("size=sm 与 size=lg 分别切换高度与字号", () => {
    const first = renderButton(() => (
      <SidebarMenuButton size="sm">小</SidebarMenuButton>
    ));
    flush();
    expect(menuButton()).toHaveAttribute("data-size", "sm");
    flush();
    expect(menuButton()).toHaveClass("h-7", "text-xs");
    first.unmount();

    renderButton(() => <SidebarMenuButton size="lg">大</SidebarMenuButton>);
    flush();
    expect(menuButton()).toHaveAttribute("data-size", "lg");
    flush();
    expect(menuButton()).toHaveClass("h-12", "text-sm");
  });

  it("component 可切换为自定义标签", () => {
    renderButton(() => (
      <SidebarMenuButton component="a" href="/home">
        项目
      </SidebarMenuButton>
    ));

    flush();

    expect(menuButton().tagName).toBe("A");
    flush();
    expect(menuButton()).toHaveAttribute("href", "/home");
  });

  it("显式 type 可覆盖默认 button 类型", () => {
    renderButton(() => (
      <SidebarMenuButton type="submit">提交</SidebarMenuButton>
    ));

    flush();
    expect(menuButton()).toHaveAttribute("type", "submit");
  });

  it("class 与 classList 参与合并", () => {
    renderButton(() => (
      <SidebarMenuButton
        class={["px-4", { "keep-me": true, "drop-me": false }]}
      >
        项目
      </SidebarMenuButton>
    ));

    flush();

    expect(menuButton()).toHaveClass("flex", "w-full", "items-center", "px-4");
    flush();
    expect(menuButton()).toHaveClass("keep-me");
    flush();
    expect(menuButton()).not.toHaveClass("drop-me");
  });
});

describe("SidebarMenuButton - tooltip 路径", () => {
  it("tooltip 路径下 classList 同样生效（回归）", () => {
    renderButton(() => (
      <SidebarMenuButton tooltip="提示文字" class={{ "my-flag": true }}>
        项目
      </SidebarMenuButton>
    ));

    flush();

    expect(menuButton()).toHaveClass("my-flag");
  });

  it("tooltip 为字符串时，展开态下禁用 tooltip、不渲染浮层", async () => {
    renderButton(() => (
      <SidebarMenuButton tooltip="提示文字">项目</SidebarMenuButton>
    ));

    flush();

    expect(menuButton()).toHaveAttribute("data-state", "closed");

    fireEvent.focus(menuButton());
    await tick();

    // 展开时 Tooltip 处于 disabled：不应打开，也不应有 role=tooltip 节点
    flush();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("tooltip 为对象时可用 children 定制内容，折叠态下正常打开", async () => {
    renderButton(
      () => (
        <SidebarMenuButton tooltip={{ children: "对象提示", side: "right" }}>
          项目
        </SidebarMenuButton>
      ),
      { defaultOpen: false },
    );

    fireEvent.focus(menuButton());
    await tick();

    const content = document.querySelector('[role="tooltip"]') as HTMLElement;
    flush();
    expect(content).toHaveTextContent("对象提示");
    flush();
    expect(content).not.toHaveAttribute("hidden");
  });

  it("tooltip 路径仍透传 data-* 与自定义属性", () => {
    renderButton(() => (
      <SidebarMenuButton tooltip="提示" data-track="nav" id="nav-item">
        项目
      </SidebarMenuButton>
    ));

    flush();

    expect(menuButton()).toHaveAttribute("data-track", "nav");
    flush();
    expect(menuButton()).toHaveAttribute("id", "nav-item");
  });
});
