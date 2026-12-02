import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SidebarMenuSubItem } from "~/components/sidebar/SidebarMenuSubItem/SidebarMenuSubItem";
import { flush } from "solid-js";

function item(): HTMLElement {
  return document.querySelector(
    '[data-slot="sidebar-menu-sub-item"]',
  ) as HTMLElement;
}

describe("SidebarMenuSubItem", () => {
  it("渲染为 li 并带 data-sidebar", () => {
    render(() => <SidebarMenuSubItem />);

    flush();

    expect(item().tagName).toBe("LI");
    flush();
    expect(item()).toHaveAttribute("data-sidebar", "menu-sub-item");
  });

  it("class 参与合并", () => {
    render(() => <SidebarMenuSubItem class="mt-1" />);

    flush();

    expect(item()).toHaveClass("group/menu-sub-item", "relative", "mt-1");
  });

  it("classList 以布尔条件增删 class", () => {
    render(() => (
      <SidebarMenuSubItem class={{ "keep-me": true, "drop-me": false }} />
    ));

    flush();

    expect(item()).toHaveClass("keep-me");
    flush();
    expect(item()).not.toHaveClass("drop-me");
  });

  it("透传未消费的原生属性与子节点", () => {
    render(() => (
      <SidebarMenuSubItem id="sub-item-id">
        <span>子条目</span>
      </SidebarMenuSubItem>
    ));

    flush();

    expect(item()).toHaveAttribute("id", "sub-item-id");
    flush();
    expect(item()).toHaveTextContent("子条目");
  });
});
