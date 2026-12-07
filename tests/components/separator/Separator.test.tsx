import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Separator } from "~/components/separator";
import { flush } from "solid-js";

describe("Separator", () => {
  it("默认为水平 separator，并暴露 aria-orientation", () => {
    const { container } = render(() => <Separator />);
    const separator = container.querySelector(
      '[data-slot="separator"]',
    ) as HTMLElement;

    flush();

    expect(separator).toHaveAttribute("role", "separator");
    flush();
    expect(separator).toHaveAttribute("aria-orientation", "horizontal");
    flush();
    expect(separator).toHaveAttribute("data-orientation", "horizontal");
  });

  it("orientation 显式 undefined 时仍按 horizontal", () => {
    const { container } = render(() => <Separator orientation={undefined} />);
    const separator = container.querySelector(
      '[data-slot="separator"]',
    ) as HTMLElement;
    flush();

    expect(separator).toHaveAttribute("aria-orientation", "horizontal");
    expect(separator).toHaveAttribute("data-orientation", "horizontal");
  });

  it("vertical 同时更新 aria 与 data 属性", () => {
    const { container } = render(() => <Separator orientation="vertical" />);
    const separator = container.querySelector(
      '[data-slot="separator"]',
    ) as HTMLElement;

    flush();

    expect(separator).toHaveAttribute("aria-orientation", "vertical");
    flush();
    expect(separator).toHaveAttribute("data-orientation", "vertical");
    flush();
    expect(separator).toHaveAttribute("data-vertical", "");
  });

  it("decorative 时不进入无障碍树", () => {
    const { container } = render(() => <Separator decorative />);
    const separator = container.querySelector(
      '[data-slot="separator"]',
    ) as HTMLElement;

    flush();

    expect(separator).toHaveAttribute("role", "none");
    flush();
    expect(separator).not.toHaveAttribute("aria-orientation");
  });

  it("合并 class / classList", () => {
    const { container } = render(() => (
      <Separator class={["my-separator", { extra: true }]} />
    ));
    const separator = container.querySelector(
      '[data-slot="separator"]',
    ) as HTMLElement;

    flush();

    expect(separator).toHaveClass("my-separator", "extra");
  });
});
