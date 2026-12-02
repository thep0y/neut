import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { AvatarGroup } from "~/components/avatar/AvatarGroup/AvatarGroup";
import { flush } from "solid-js";

/** AvatarGroup：`data-slot="avatar-group"` 的 div 部件。 */
describe("AvatarGroup", () => {
  it("渲染并带 data-slot", () => {
    const { container } = render(() => <AvatarGroup />);
    const element = container.querySelector('[data-slot="avatar-group"]');

    flush();

    expect(element?.tagName).toBe("DIV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <AvatarGroup class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="avatar-group"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性", () => {
    const { container } = render(() => (
      <AvatarGroup id="x" aria-label="标签" />
    ));
    const element = container.querySelector('[data-slot="avatar-group"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("标签");
  });
});
