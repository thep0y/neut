import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Field } from "~/components/field/Field/Field";
import { flush } from "solid-js";

/** Field：`data-slot="field"` 的 div 包装层，样式 + 属性透传。 */
describe("Field", () => {
  it("渲染 div 并带 data-slot=field", () => {
    const { container } = render(() => <Field />);
    const element = container.querySelector('[data-slot="field"]');

    flush();

    expect(element?.tagName).toBe("DIV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <Field class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="field"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("默认竖向、role=group，orientation 可覆盖", () => {
    const vertical = render(() => <Field />);
    const element = vertical.container.querySelector('[data-slot="field"]');
    flush();
    expect(element?.getAttribute("role")).toBe("group");
    flush();
    expect(element?.getAttribute("data-orientation")).toBe("vertical");

    const horizontal = render(() => <Field orientation="horizontal" />);
    flush();
    expect(
      horizontal.container
        .querySelector('[data-slot="field"]')
        ?.getAttribute("data-orientation"),
    ).toBe("horizontal");
  });

  it("orientation 显式 undefined 时仍按 vertical", () => {
    const { container } = render(() => <Field orientation={undefined} />);
    flush();

    expect(
      container
        .querySelector('[data-slot="field"]')
        ?.getAttribute("data-orientation"),
    ).toBe("vertical");
  });

  it("透传其余属性与 children", () => {
    const { container } = render(() => (
      <Field id="x" aria-label="标签">
        <span data-testid="child">内容</span>
      </Field>
    ));
    const element = container.querySelector('[data-slot="field"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("标签");
    flush();
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});
