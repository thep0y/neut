import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { ItemActions } from "~/components/item/ItemActions/ItemActions";
import { flush } from "solid-js";

/** ItemActions：`data-slot="item-actions"` 的 div 包装层。 */
describe("ItemActions", () => {
  it("渲染 div 并带 data-slot=item-actions（避免 p 里嵌块级子元素）", () => {
    const { container } = render(() => <ItemActions />);
    const element = container.querySelector('[data-slot="item-actions"]');

    flush();

    expect(element?.tagName).toBe("DIV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <ItemActions class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="item-actions"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性与 children", () => {
    const { container } = render(() => (
      <ItemActions id="x" aria-label="标签">
        <span data-testid="child">内容</span>
      </ItemActions>
    ));
    const element = container.querySelector('[data-slot="item-actions"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("标签");
    flush();
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});
