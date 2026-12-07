import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { ItemMedia } from "~/components/item/ItemMedia/ItemMedia";
import { flush } from "solid-js";

/** ItemMedia：条目里的图标/图片容器，variant 决定尺寸与裁剪。 */
function mediaOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector('[data-slot="item-media"]');
}

describe("ItemMedia", () => {
  it("默认 variant=ghost，并把它写到 data 属性", () => {
    const { container } = render(() => <ItemMedia />);
    const element = mediaOf(container)!;

    flush();

    expect(element.tagName).toBe("DIV");
    flush();
    expect(element.getAttribute("data-variant")).toBe("ghost");
    flush();
    expect(element.className).toContain("bg-transparent");
  });

  it("variant 显式 undefined 时仍按 ghost", () => {
    const { container } = render(() => <ItemMedia variant={undefined} />);
    flush();

    expect(mediaOf(container)?.getAttribute("data-variant")).toBe("ghost");
  });

  it("variant=icon 给内联图标定尺寸", () => {
    const { container } = render(() => <ItemMedia variant="icon" />);

    flush();

    expect(mediaOf(container)?.getAttribute("data-variant")).toBe("icon");
    flush();
    expect(mediaOf(container)?.className).toContain("size-4");
  });

  it("variant=image 加裁剪与图片填充规则", () => {
    const { container } = render(() => <ItemMedia variant="image" />);

    flush();

    expect(mediaOf(container)?.className).toContain("size-10");
    flush();
    expect(mediaOf(container)?.className).toContain("[&_img]:object-cover");
  });

  it("合并 class / classList 并透传其余属性与 children", () => {
    const { container } = render(() => (
      <ItemMedia class={["my-media", { "is-round": true }]} id="m">
        <svg data-testid="icon" />
      </ItemMedia>
    ));
    const element = mediaOf(container)!;

    flush();

    expect(element.className).toContain("my-media");
    flush();
    expect(element.className).toContain("is-round");
    flush();
    expect(element.id).toBe("m");
    flush();
    expect(container.querySelector('[data-testid="icon"]')).not.toBeNull();
  });
});
