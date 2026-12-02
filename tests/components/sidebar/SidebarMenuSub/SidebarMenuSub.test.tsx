import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SidebarMenuSub } from "~/components/sidebar/SidebarMenuSub/SidebarMenuSub";
import { flush } from "solid-js";

function sub(): HTMLElement {
  return document.querySelector(
    '[data-slot="sidebar-menu-sub"]',
  ) as HTMLElement;
}

describe("SidebarMenuSub", () => {
  it("渲染为 ul 并带 data-sidebar", () => {
    render(() => <SidebarMenuSub />);

    flush();

    expect(sub().tagName).toBe("UL");
    flush();
    expect(sub()).toHaveAttribute("data-sidebar", "menu-sub");
  });

  it("class 参与合并并覆盖冲突的横向内边距", () => {
    render(() => <SidebarMenuSub class="px-4" />);

    flush();

    expect(sub()).toHaveClass(
      "flex",
      "min-w-0",
      "flex-col",
      "border-l",
      "px-4",
    );
    flush();
    expect(sub()).not.toHaveClass("px-2.5");
  });

  it("classList 以布尔条件增删 class", () => {
    render(() => (
      <SidebarMenuSub class={{ "keep-me": true, "drop-me": false }} />
    ));

    flush();

    expect(sub()).toHaveClass("keep-me");
    flush();
    expect(sub()).not.toHaveClass("drop-me");
  });

  it("透传未消费的原生属性与子节点", () => {
    render(() => (
      <SidebarMenuSub id="sub-id">
        <li>子项</li>
      </SidebarMenuSub>
    ));

    flush();

    expect(sub()).toHaveAttribute("id", "sub-id");
    flush();
    expect(sub()).toHaveTextContent("子项");
  });
});
