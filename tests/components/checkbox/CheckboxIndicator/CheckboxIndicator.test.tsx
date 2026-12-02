import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { CheckboxIndicator } from "~/components/checkbox/CheckboxIndicator/CheckboxIndicator";

/** Indicator 是展示部件：checked=false 时整体不渲染，checked=true 时带 presence 属性。 */
describe("CheckboxIndicator", () => {
  it("checked=false 时不渲染", () => {
    const { container } = render(() => <CheckboxIndicator checked={false} />);
    flush();

    expect(
      container.querySelector('[data-slot="checkbox-indicator"]'),
    ).toBeNull();
  });

  it("checked=true 时渲染并带 data-checked presence", () => {
    const { container } = render(() => <CheckboxIndicator checked />);
    flush();

    expect(
      container.querySelector('[data-slot="checkbox-indicator"]'),
    ).toHaveAttribute("data-checked");
  });

  it("支持 class 合并", () => {
    const { container } = render(() => (
      <CheckboxIndicator checked class="my-indicator" />
    ));
    flush();

    expect(
      container.querySelector('[data-slot="checkbox-indicator"]'),
    ).toHaveClass("my-indicator");
  });
});
