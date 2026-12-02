import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Skeleton } from "~/components/skeleton/Skeleton";

describe("Skeleton", () => {
  it("输出 data-slot、合并 class 并透传原生属性", () => {
    const { container } = render(() => (
      <Skeleton class="h-4" aria-label="加载中" data-testid="skeleton" />
    ));
    const el = container.querySelector('[data-testid="skeleton"]')!;

    expect(el.getAttribute("data-slot")).toBe("skeleton");
    expect(el.className).toContain("h-4");
    expect(el.className).toContain("animate-pulse");
    expect(el.getAttribute("aria-label")).toBe("加载中");
  });
});
