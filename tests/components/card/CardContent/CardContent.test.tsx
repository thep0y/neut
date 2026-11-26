import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { CardContent } from "~/components/card/CardContent/CardContent";
import { flush } from "solid-js";

/** CardContent：`data-slot="card-content"` 的 div 部件。 */
describe("CardContent", () => {
  it("渲染 div 并带 data-slot", () => {
    const { container } = render(() => <CardContent />);
    const element = container.querySelector('[data-slot="card-content"]');

    flush();

    expect(element?.tagName).toBe("DIV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <CardContent class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="card-content"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性与 children", () => {
    const { container } = render(() => (
      <CardContent id="x" aria-label="卡片">
        <span data-testid="child">内容</span>
      </CardContent>
    ));
    const element = container.querySelector('[data-slot="card-content"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("卡片");
    flush();
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});
