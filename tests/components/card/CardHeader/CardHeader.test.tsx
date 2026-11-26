import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { CardHeader } from "~/components/card/CardHeader/CardHeader";
import { flush } from "solid-js";

/** CardHeader：`data-slot="card-header"` 的 div 部件。 */
describe("CardHeader", () => {
  it("渲染 div 并带 data-slot", () => {
    const { container } = render(() => <CardHeader />);
    const element = container.querySelector('[data-slot="card-header"]');

    flush();

    expect(element?.tagName).toBe("DIV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <CardHeader class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="card-header"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性与 children", () => {
    const { container } = render(() => (
      <CardHeader id="x" aria-label="卡片">
        <span data-testid="child">内容</span>
      </CardHeader>
    ));
    const element = container.querySelector('[data-slot="card-header"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("卡片");
    flush();
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});
