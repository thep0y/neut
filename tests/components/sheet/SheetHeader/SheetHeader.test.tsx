import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SheetHeader } from "~/components/sheet/SheetHeader/SheetHeader";
import { flush } from "solid-js";

function header(): HTMLElement {
  return document.querySelector('[data-slot="sheet-header"]') as HTMLElement;
}

describe("SheetHeader", () => {
  it("渲染带 data-slot 的容器并容纳 children", () => {
    render(() => <SheetHeader>标题区</SheetHeader>);

    flush();

    expect(header().tagName).toBe("DIV");
    flush();
    expect(header()).toHaveAttribute("data-slot", "sheet-header");
    flush();
    expect(header()).toHaveTextContent("标题区");
  });

  it("合并外部 class 与 classList，并透传其余属性", () => {
    render(() => (
      <SheetHeader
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
