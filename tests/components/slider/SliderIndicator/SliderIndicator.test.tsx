import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SliderContext } from "~/components/slider/Slider/Slider.context";
import { SliderIndicator } from "~/components/slider/SliderIndicator";
import { type SliderCtx, fakeCtx } from "~tests/components/slider/test-utils";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";

function wrapper(value: SliderCtx) {
  return (props: { children: JSX.Element }) => (
    <SliderContext value={value}>{props.children}</SliderContext>
  );
}

function indicator(container: HTMLElement): HTMLElement {
  return container.querySelector('[data-slot="slider-range"]') as HTMLElement;
}

describe("SliderIndicator", () => {
  it("写出 data-slot 与 data-orientation", () => {
    const { container } = render(() => <SliderIndicator />, {
      wrapper: wrapper(fakeCtx()),
    });

    flush();

    expect(indicator(container)).toHaveAttribute("data-slot", "slider-range");
    flush();
    expect(indicator(container)).toHaveAttribute(
      "data-orientation",
      "horizontal",
    );
  });

  it("横向 range：start/relative-size 由首尾 thumb 决定", () => {
    const { container } = render(() => <SliderIndicator />, {
      wrapper: wrapper(fakeCtx({ values: () => [20, 60] })),
    });

    flush();

    expect(
      indicator(container).style.getPropertyValue("--start-position"),
    ).toBe("20%");
    flush();
    expect(indicator(container).style.getPropertyValue("--relative-size")).toBe(
      "40%",
    );
  });

  it("纵向把两个变量对调，让 indicator 从底部起算", () => {
    const { container } = render(() => <SliderIndicator />, {
      wrapper: wrapper(
        fakeCtx({ values: () => [20, 60], orientation: () => "vertical" }),
      ),
    });

    flush();

    expect(indicator(container).style.getPropertyValue("--relative-size")).toBe(
      "20%",
    );
    flush();
    expect(
      indicator(container).style.getPropertyValue("--start-position"),
    ).toBe("40%");
  });

  it("透传 class、classList 与其余属性", () => {
    const { container } = render(
      () => (
        <SliderIndicator
          class={["my-range", { "is-wide": true }]}
          data-testid="range"
        />
      ),
      { wrapper: wrapper(fakeCtx()) },
    );

    flush();

    expect(indicator(container)).toHaveClass("my-range");
    flush();
    expect(indicator(container)).toHaveClass("is-wide");
    flush();
    expect(indicator(container)).toHaveAttribute("data-testid", "range");
  });
});
