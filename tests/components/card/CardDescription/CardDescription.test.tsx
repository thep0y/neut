import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { CardDescription } from "~/components/card/CardDescription/CardDescription";
import { flush } from "solid-js";

/** CardDescription：`data-slot="card-description"` 的 div 部件。 */
describe("CardDescription", () => {
  it("渲染 div 并带 data-slot", () => {
    const { container } = render(() => <CardDescription />);
    const element = container.querySelector('[data-slot="card-description"]');

    flush();

    expect(element?.tagName).toBe("DIV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <CardDescription class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="card-description"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性与 children", () => {
    const { container } = render(() => (
      <CardDescription id="x" aria-label="卡片">
        <span data-testid="child">内容</span>
      </CardDescription>
    ));
    const element = container.querySelector('[data-slot="card-description"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("卡片");
    flush();
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});
