import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { DrawerFooter } from "~/components/drawer/DrawerFooter/DrawerFooter";
import { flush } from "solid-js";

function footer(): HTMLElement {
  return document.querySelector('[data-slot="drawer-footer"]') as HTMLElement;
}

describe("DrawerFooter", () => {
  it("渲染带 data-slot 的容器并容纳 children", () => {
    render(() => <DrawerFooter>按钮区</DrawerFooter>);

    flush();

    expect(footer().tagName).toBe("DIV");
    flush();
    expect(footer()).toHaveAttribute("data-slot", "drawer-footer");
    flush();
    expect(footer()).toHaveTextContent("按钮区");
  });

  it("合并外部 class 与 classList，并透传其余属性", () => {
    render(() => (
      <DrawerFooter
        class={["my-footer", { "is-sticky": true }]}
        data-testid="footer-extra"
      />
    ));

    flush();

    expect(footer()).toHaveClass("my-footer");
    flush();
    expect(footer()).toHaveClass("is-sticky");
    flush();
    expect(footer()).toHaveAttribute("data-testid", "footer-extra");
  });
});
