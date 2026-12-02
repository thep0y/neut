import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { BreadcrumbPage } from "~/components/breadcrumb/BreadcrumbPage/BreadcrumbPage";
import { flush } from "solid-js";

/** BreadcrumbPage：当前页，用 `aria-current` 表达而不是链接。 */
describe("BreadcrumbPage", () => {
  it("渲染 span，带 aria-current=page 且不可交互、不进入 Tab 序列", () => {
    const { container } = render(() => <BreadcrumbPage>当前页</BreadcrumbPage>);
    const page = container.querySelector('[data-slot="breadcrumb-page"]')!;

    flush();

    expect(page.tagName).toBe("SPAN");
    flush();
    expect(page.getAttribute("aria-current")).toBe("page");
    flush();
    expect(page.getAttribute("aria-disabled")).toBe("true");
    flush();
    expect(page.getAttribute("tabindex")).toBeNull();
    flush();
    expect(page.textContent).toBe("当前页");
  });

  it("合并类名与 classList 并透传其余属性", () => {
    const { container } = render(() => (
      <BreadcrumbPage class={["my-page", { bold: true }]} id="p" />
    ));
    const page = container.querySelector('[data-slot="breadcrumb-page"]')!;

    flush();

    expect(page.className).toContain("my-page");
    flush();
    expect(page.className).toContain("bold");
    flush();
    expect(page.id).toBe("p");
  });
});
