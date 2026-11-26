import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { AvatarBadge } from "~/components/avatar/AvatarBadge/AvatarBadge";
import { flush } from "solid-js";

/** AvatarBadge：`data-slot="avatar-badge"` 的 span 部件。 */
describe("AvatarBadge", () => {
  it("渲染并带 data-slot", () => {
    const { container } = render(() => <AvatarBadge />);
    const element = container.querySelector('[data-slot="avatar-badge"]');

    flush();

    expect(element?.tagName).toBe("SPAN");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <AvatarBadge class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="avatar-badge"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性", () => {
    const { container } = render(() => (
      <AvatarBadge id="x" aria-label="标签" />
    ));
    const element = container.querySelector('[data-slot="avatar-badge"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("标签");
  });
});
