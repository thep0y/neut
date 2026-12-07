import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { BreadcrumbEllipsis } from "~/components/breadcrumb/BreadcrumbEllipsis/BreadcrumbEllipsis";
import { flush } from "solid-js";

/** BreadcrumbEllipsis：折叠标记，视觉上隐藏但对辅助技术保留 "More" 文案。 */
describe("BreadcrumbEllipsis", () => {
  it("渲染省略号与 sr-only 文案，并让辅助技术读到 More", () => {
    const { container } = render(() => <BreadcrumbEllipsis />);
    const ellipsis = container.querySelector(
      '[data-slot="breadcrumb-ellipsis"]',
    )!;

    flush();

    expect(ellipsis.tagName).toBe("SPAN");
    flush();
    expect(ellipsis).not.toHaveAttribute("aria-hidden");
    flush();
    expect(ellipsis.querySelector("svg")).not.toBeNull();
    flush();
    expect(ellipsis.querySelector(".sr-only")?.textContent).toBe("More");
  });

  it("合并类名与 classList 并透传其余属性", () => {
    const { container } = render(() => (
      <BreadcrumbEllipsis class={["my-dots", { faded: true }]} id="e" />
    ));
    const ellipsis = container.querySelector(
      '[data-slot="breadcrumb-ellipsis"]',
    )!;

    flush();

    expect(ellipsis.className).toContain("my-dots");
    flush();
    expect(ellipsis.className).toContain("faded");
    flush();
    expect(ellipsis.id).toBe("e");
  });
});
