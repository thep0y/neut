import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { FieldLegend } from "~/components/field/FieldLegend/FieldLegend";
import { flush } from "solid-js";

/** FieldLegend：fieldset 的图例，默认 variant=legend。 */
describe("FieldLegend", () => {
  it("variant 显式 undefined 时仍按 legend，并渲染 children", () => {
    const { container } = render(() => (
      <FieldLegend variant={undefined}>组标题</FieldLegend>
    ));
    const element = container.querySelector('[data-slot="field-legend"]');
    flush();

    expect(element?.getAttribute("data-variant")).toBe("legend");
    expect(element?.textContent).toBe("组标题");
  });

  it("渲染 legend，默认 variant=legend", () => {
    const { container } = render(() => <FieldLegend>收货信息</FieldLegend>);
    const element = container.querySelector('[data-slot="field-legend"]');

    flush();

    expect(element?.tagName).toBe("LEGEND");
    flush();
    expect(element?.getAttribute("data-variant")).toBe("legend");
    flush();
    expect(element?.className).toContain("data-[variant=legend]:text-base");
  });

  it("variant=label 时样式与 data 属性同步变化", () => {
    const { container } = render(() => <FieldLegend variant="label" />);
    const element = container.querySelector('[data-slot="field-legend"]');

    flush();

    expect(element?.getAttribute("data-variant")).toBe("label");
    flush();
    expect(element?.className).toContain("data-[variant=label]:text-sm");
  });

  it("合并 class / classList 并透传其余属性", () => {
    const { container } = render(() => (
      <FieldLegend class={["my-legend", { "is-bold": true }]} id="lg" />
    ));
    const element = container.querySelector('[data-slot="field-legend"]');

    flush();

    expect(element?.className).toContain("my-legend");
    flush();
    expect(element?.className).toContain("is-bold");
    flush();
    expect(element?.id).toBe("lg");
  });
});
