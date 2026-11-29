import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Spinner } from "~/components/spinner/Spinner";
import { flush } from "solid-js";

/** Spinner：加载指示器，带 role=status 与可访问名。 */
function spinnerOf(container: HTMLElement): SVGElement {
  return container.querySelector("svg") as SVGElement;
}

describe("Spinner", () => {
  it("带 role=status 与 aria-label", () => {
    const { container } = render(() => <Spinner />);
    const spinner = spinnerOf(container);

    flush();

    expect(spinner.getAttribute("role")).toBe("status");
    flush();
    expect(spinner.getAttribute("aria-label")).toBe("Loading");
  });

  it("带 data-slot=spinner（供 AttachmentMedia 等样式选择器命中）", () => {
    const { container } = render(() => <Spinner />);

    flush();

    expect(spinnerOf(container).getAttribute("data-slot")).toBe("spinner");
  });

  it("允许用 aria-label 覆盖默认文案", () => {
    const { container } = render(() => <Spinner aria-label="加载中" />);

    flush();

    expect(spinnerOf(container).getAttribute("aria-label")).toBe("加载中");
  });

  it("合并 class 与 classList 并透传其余属性", () => {
    const { container } = render(() => (
      <Spinner class={["my-spinner", { "is-spinning": true }]} id="s" />
    ));
    const spinner = spinnerOf(container);

    flush();

    expect(spinner.getAttribute("class")).toContain("my-spinner");
    flush();
    expect(spinner.getAttribute("class")).toContain("is-spinning");
    flush();
    expect(spinner.id).toBe("s");
  });
});
