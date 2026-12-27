import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { ItemSeparator } from "~/components/item/ItemSeparator/ItemSeparator";
import { flush } from "solid-js";

/** ItemSeparator：复用 Separator 的水平分隔线，额外带 item 的 slot 标记。 */
describe("ItemSeparator", () => {
  it("渲染带 data-slot=item-separator 的水平分隔线", () => {
    const { container } = render(() => <ItemSeparator />);
    const element = container.querySelector('[data-slot="item-separator"]');

    flush();

    expect(element).not.toBeNull();
    flush();
    expect(element?.getAttribute("data-orientation")).toBe("horizontal");
  });

  it("合并 class / classList 并透传其余属性", () => {
    const { container } = render(() => (
      <ItemSeparator class={["my-sep", { "is-thin": true }]} />
    ));
    const element = container.querySelector('[data-slot="item-separator"]')!;

    flush();

    expect(element.className).toContain("my-sep");
    flush();
    expect(element.className).toContain("is-thin");
  });

  it("默认作为列表装饰不暴露 separator 角色，可按需恢复", () => {
    const view = render(() => (
      <>
        <ItemSeparator />
        <ItemSeparator decorative={false} />
      </>
    ));
    const [decorative, semantic] = Array.from(
      view.container.querySelectorAll('[data-slot="item-separator"]'),
    );

    flush();

    expect(decorative).toHaveAttribute("role", "none");
    expect(semantic).toHaveAttribute("role", "separator");
  });
});
