import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Pagination } from "~/components/pagination/Pagination/Pagination";
import { flush } from "solid-js";

/** Pagination：`nav[aria-label=pagination]` 容器。 */
describe("Pagination", () => {
  it("渲染 nav 并带 aria-label 与 data-slot", () => {
    const { container } = render(() => <Pagination />);
    const nav = container.querySelector('[data-slot="pagination"]');

    flush();

    expect(nav?.tagName).toBe("NAV");
    flush();
    expect(nav?.getAttribute("aria-label")).toBe("pagination");
  });

  it("允许用 aria-label 覆盖默认文案", () => {
    const { container } = render(() => <Pagination aria-label="分页" />);
    const nav = container.querySelector('[data-slot="pagination"]');

    flush();

    expect(nav?.getAttribute("aria-label")).toBe("分页");
  });

  it("合并类名与 classList", () => {
    const { container } = render(() => (
      <Pagination class={["my-pagination", { "is-centered": true }]} />
    ));
    const nav = container.querySelector('[data-slot="pagination"]');

    flush();

    expect(nav?.className).toContain("my-pagination");
    flush();
    expect(nav?.className).toContain("is-centered");
  });

  it("透传其余属性与 children", () => {
    const { container } = render(() => (
      <Pagination id="pg">
        <span data-testid="child" />
      </Pagination>
    ));

    flush();

    expect(container.querySelector('[data-slot="pagination"]')?.id).toBe("pg");
    flush();
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});
