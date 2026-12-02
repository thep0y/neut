import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { DrawerHeader } from "~/components/drawer/DrawerHeader/DrawerHeader";
import { flush } from "solid-js";

function header(): HTMLElement {
  return document.querySelector('[data-slot="drawer-header"]') as HTMLElement;
}

describe("DrawerHeader", () => {
  it("渲染带 data-slot 的容器并容纳 children", () => {
    render(() => <DrawerHeader>标题区</DrawerHeader>);

    flush();

    expect(header().tagName).toBe("DIV");
    flush();
    expect(header()).toHaveAttribute("data-slot", "drawer-header");
    flush();
    expect(header()).toHaveTextContent("标题区");
  });

  it("合并外部 class 与 classList，并透传其余属性", () => {
    render(() => (
      <DrawerHeader
        class={["my-header", { "is-tight": true }]}
        data-testid="header-extra"
      />
    ));

    flush();

    expect(header()).toHaveClass("my-header");
    flush();
    expect(header()).toHaveClass("is-tight");
    flush();
    expect(header()).toHaveAttribute("data-testid", "header-extra");
  });
});
