import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { DropdownMenu } from "~/components/dropdown-menu/DropdownMenu/DropdownMenu";
import { DropdownMenuContent } from "~/components/dropdown-menu/DropdownMenuContent/DropdownMenuContent";
import { DropdownMenuItem } from "~/components/dropdown-menu/DropdownMenuItem/DropdownMenuItem";
import { DropdownMenuPortal } from "~/components/dropdown-menu/DropdownMenuPortal/DropdownMenuPortal";
import { DropdownMenuTrigger } from "~/components/dropdown-menu/DropdownMenuTrigger/DropdownMenuTrigger";

/**
 * Portal 现在只负责把 container 传给 Content，自身不渲染 wrapper DOM。
 * 这样 body 下不会多一层 div，也支持自定义挂载容器。
 */
describe("DropdownMenuPortal", () => {
  it("自身不渲染额外 wrapper", () => {
    render(() => (
      <DropdownMenuPortal>
        <span data-x="marker">内容</span>
      </DropdownMenuPortal>
    ));
    flush();

    expect(
      document.querySelector('[data-slot="dropdown-menu-portal"]'),
    ).toBeNull();
    expect(document.querySelector('[data-x="marker"]')).toHaveTextContent(
      "内容",
    );
  });

  it("container 传给 DropdownMenuContent，浮层挂到指定容器", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    render(() => (
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>打开菜单</DropdownMenuTrigger>
        <DropdownMenuPortal container={host}>
          <DropdownMenuContent>
            <DropdownMenuItem>菜单项</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenu>
    ));
    flush();

    const content = document.querySelector(
      '[data-slot="dropdown-menu-content"]',
    )!;
    expect(host.contains(content)).toBe(true);
  });

  it("未包 Portal 时仍默认挂到 body", () => {
    render(() => (
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>打开菜单</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>菜单项</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ));
    flush();

    const content = document.querySelector(
      '[data-slot="dropdown-menu-content"]',
    )!;
    expect(content.parentElement?.parentElement).toBe(document.body);
  });
});
