import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { AvatarGroupCount } from "~/components/avatar/AvatarGroupCount/AvatarGroupCount";
import { flush } from "solid-js";

/** AvatarGroupCount：`data-slot="avatar-group-count"` 的 div 部件。 */
describe("AvatarGroupCount", () => {
  it("渲染并带 data-slot", () => {
    const { container } = render(() => <AvatarGroupCount />);
    const element = container.querySelector('[data-slot="avatar-group-count"]');

    flush();

    expect(element?.tagName).toBe("DIV");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <AvatarGroupCount class={["my-class", { "is-on": true }]} />
    ));
    const element = container.querySelector('[data-slot="avatar-group-count"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性", () => {
    const { container } = render(() => (
      <AvatarGroupCount id="x" aria-label="标签" />
    ));
    const element = container.querySelector('[data-slot="avatar-group-count"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("aria-label")).toBe("标签");
  });
});
