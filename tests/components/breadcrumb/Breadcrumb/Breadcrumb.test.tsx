import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Breadcrumb } from "~/components/breadcrumb/Breadcrumb/Breadcrumb";
import { flush } from "solid-js";

/** Breadcrumb：`data-slot="breadcrumb"` 的 nav 包装层。 */
describe("Breadcrumb", () => {
  it("渲染并带 data-slot", () => {
    const { container } = render(() => <Breadcrumb />);
    const element = container.querySelector('[data-slot="breadcrumb"]');

    flush();

    expect(element?.tagName).toBe("NAV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <Breadcrumb class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="breadcrumb"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性与 children", () => {
    const { container } = render(() => (
      <Breadcrumb id="x" aria-label="面包屑">
        <span data-testid="child">内容</span>
      </Breadcrumb>
    ));
    const element = container.querySelector('[data-slot="breadcrumb"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("面包屑");
    flush();
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});
