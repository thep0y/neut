import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { BreadcrumbSeparator } from "~/components/breadcrumb/BreadcrumbSeparator/BreadcrumbSeparator";
import { flush } from "solid-js";

/** BreadcrumbSeparator：对辅助技术隐藏的分隔符，默认是右箭头图标。 */
describe("BreadcrumbSeparator", () => {
  it("默认渲染箭头图标，且 role=presentation + aria-hidden", () => {
    const { container } = render(() => <BreadcrumbSeparator />);
    const separator = container.querySelector(
      '[data-slot="breadcrumb-separator"]',
    )!;

    flush();

    expect(separator.tagName).toBe("LI");
    flush();
    expect(separator.getAttribute("role")).toBe("presentation");
    flush();
    expect(separator.getAttribute("aria-hidden")).toBe("true");
    flush();
    expect(separator.querySelector("svg")).not.toBeNull();
  });

  it("传 children 时替换默认图标", () => {
    const { container } = render(() => (
      <BreadcrumbSeparator>
        <span data-testid="slash">/</span>
      </BreadcrumbSeparator>
    ));

    flush();

    expect(container.querySelector('[data-testid="slash"]')).not.toBeNull();
    flush();
    expect(
      container.querySelector('[data-slot="breadcrumb-separator"] svg'),
    ).toBeNull();
  });

  it("合并类名与 classList", () => {
    const { container } = render(() => (
      <BreadcrumbSeparator class={["my-sep", { rotated: true }]} />
    ));
    const separator = container.querySelector(
      '[data-slot="breadcrumb-separator"]',
    )!;

    flush();

    expect(separator.className).toContain("my-sep");
    flush();
    expect(separator.className).toContain("rotated");
  });
});
