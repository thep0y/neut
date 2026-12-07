import { render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SidebarMenuSkeleton } from "~/components/sidebar/SidebarMenuSkeleton/SidebarMenuSkeleton";
import { flush } from "solid-js";

function root(): HTMLElement {
  return document.querySelector(
    '[data-slot="sidebar-menu-skeleton"]',
  ) as HTMLElement;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SidebarMenuSkeleton", () => {
  it("渲染骨架容器与文字骨架条", () => {
    render(() => <SidebarMenuSkeleton />);

    flush();

    expect(root()).toHaveAttribute("data-sidebar", "menu-skeleton");
    flush();
    expect(
      document.querySelectorAll('[data-sidebar="menu-skeleton-text"]'),
    ).toHaveLength(1);
    flush();
    expect(
      document.querySelector('[data-sidebar="menu-skeleton-icon"]'),
    ).toBeNull();
  });

  it("showIcon 为 true 时额外渲染图标骨架", () => {
    render(() => <SidebarMenuSkeleton showIcon />);

    const icon = document.querySelector('[data-sidebar="menu-skeleton-icon"]');
    flush();
    expect(icon).not.toBeNull();
    flush();
    expect(icon).toHaveClass("size-4", "rounded-md");
  });

  it("骨架宽度默认 70%，可用 width 覆盖", () => {
    const fallback = render(() => <SidebarMenuSkeleton />);
    flush();
    expect(
      (
        fallback.container.querySelector(
          '[data-sidebar="menu-skeleton-text"]',
        ) as HTMLElement
      ).style.getPropertyValue("--skeleton-width"),
    ).toBe("70%");

    const custom = render(() => <SidebarMenuSkeleton width="55%" />);
    flush();
    expect(
      (
        custom.container.querySelector(
          '[data-sidebar="menu-skeleton-text"]',
        ) as HTMLElement
      ).style.getPropertyValue("--skeleton-width"),
    ).toBe("55%");
  });

  it("class 与 classList 参与合并", () => {
    render(() => (
      <SidebarMenuSkeleton
        class={["h-10", { "keep-me": true, "drop-me": false }]}
      />
    ));

    flush();

    expect(root()).toHaveClass(
      "flex",
      "items-center",
      "gap-2",
      "rounded-md",
      "h-10",
    );
    flush();
    expect(root()).toHaveClass("keep-me");
    flush();
    expect(root()).not.toHaveClass("drop-me");
  });
});
