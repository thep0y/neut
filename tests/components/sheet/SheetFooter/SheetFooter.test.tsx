import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SheetFooter } from "~/components/sheet/SheetFooter/SheetFooter";
import { flush } from "solid-js";

function footer(): HTMLElement {
  return document.querySelector('[data-slot="sheet-footer"]') as HTMLElement;
}

describe("SheetFooter", () => {
  it("渲染带 data-slot 的容器并容纳 children", () => {
    render(() => <SheetFooter>操作区</SheetFooter>);

    flush();

    expect(footer().tagName).toBe("DIV");
    flush();
    expect(footer()).toHaveAttribute("data-slot", "sheet-footer");
    flush();
    expect(footer()).toHaveTextContent("操作区");
  });

  it("合并外部 class 与 classList，并透传其余属性", () => {
    render(() => (
      <SheetFooter
        class={["my-footer", { "is-stacked": true }]}
        data-testid="footer-extra"
      />
    ));

    flush();

    expect(footer()).toHaveClass("my-footer");
    flush();
    expect(footer()).toHaveClass("is-stacked");
    flush();
    expect(footer()).toHaveAttribute("data-testid", "footer-extra");
  });
});
