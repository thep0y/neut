import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SidebarMenuSubButton } from "~/components/sidebar/SidebarMenuSubButton/SidebarMenuSubButton";
import { SidebarMenuSubItem } from "~/components/sidebar/SidebarMenuSubItem/SidebarMenuSubItem";
import { flush } from "solid-js";

function button(): HTMLElement {
  return document.querySelector(
    '[data-slot="sidebar-menu-sub-button"]',
  ) as HTMLElement;
}

describe("SidebarMenuSubButton", () => {
  it("默认渲染为 a，且默认 size=md、data-active=false", () => {
    render(() => <SidebarMenuSubButton href="/x">子按钮</SidebarMenuSubButton>);

    flush();

    expect(button().tagName).toBe("A");
    flush();
    expect(button()).toHaveAttribute("data-sidebar", "menu-sub-button");
    flush();
    expect(button()).toHaveAttribute("data-size", "md");
    flush();
    expect(button()).toHaveAttribute("data-active", "false");
    flush();
    expect(button()).toHaveAttribute("href", "/x");
  });

  it("isActive/size 显式 undefined 时仍按默认值", () => {
    render(() => (
      <SidebarMenuSubButton isActive={undefined} size={undefined} href="/x">
        子按钮
      </SidebarMenuSubButton>
    ));
    flush();

    expect(button().tagName).toBe("A");
    expect(button()).toHaveAttribute("data-size", "md");
    expect(button()).toHaveAttribute("data-active", "false");
    expect(button()).toHaveTextContent("子按钮");
  });

  it("isActive 为 true 时输出 data-active=true", () => {
    render(() => <SidebarMenuSubButton isActive>当前</SidebarMenuSubButton>);

    flush();

    expect(button()).toHaveAttribute("data-active", "true");
  });

  it("size=sm 时输出 data-size=sm", () => {
    render(() => <SidebarMenuSubButton size="sm">小号</SidebarMenuSubButton>);

    flush();

    expect(button()).toHaveAttribute("data-size", "sm");
  });

  it("class 与 classList 参与合并", () => {
    render(() => (
      <SidebarMenuSubButton
        class={["px-4", { "keep-me": true, "drop-me": false }]}
      />
    ));

    flush();

    expect(button()).toHaveClass(
      "flex",
      "h-7",
      "min-w-0",
      "items-center",
      "px-4",
    );
    flush();
    expect(button()).toHaveClass("keep-me");
    flush();
    expect(button()).not.toHaveClass("drop-me");
  });

  it("可作为 SidebarMenuSubItem 的子节点渲染", () => {
    render(() => (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton href="/a">条目</SidebarMenuSubButton>
      </SidebarMenuSubItem>
    ));

    const item = document.querySelector('[data-slot="sidebar-menu-sub-item"]');
    flush();
    expect(item?.contains(button())).toBe(true);
  });
});
