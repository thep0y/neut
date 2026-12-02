import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { EmptyContent } from "~/components/empty/EmptyContent/EmptyContent";
import { flush } from "solid-js";

/** EmptyContent：`data-slot="empty-content"` 的 div 部件。 */
describe("EmptyContent", () => {
  it("渲染 div 并带 data-slot", () => {
    const { container } = render(() => <EmptyContent />);
    const element = container.querySelector('[data-slot="empty-content"]');

    flush();

    expect(element?.tagName).toBe("DIV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <EmptyContent class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="empty-content"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性与 children", () => {
    const { container } = render(() => (
      <EmptyContent id="x" aria-label="空状态">
        <span data-testid="child">内容</span>
      </EmptyContent>
    ));
    const element = container.querySelector('[data-slot="empty-content"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("空状态");
    flush();
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});
