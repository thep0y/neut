import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { AspectRatio } from "~/components/aspect-ratio/AspectRatio";
import { flush } from "solid-js";

/** AspectRatio：用 `--ratio` 自定义属性驱动宽高比。 */
function ratioOf(container: HTMLElement): HTMLElement {
  return container.querySelector('[data-slot="aspect-ratio"]') as HTMLElement;
}

describe("AspectRatio", () => {
  it("把 ratio 写成 --ratio 自定义属性", () => {
    const { container } = render(() => <AspectRatio ratio={16 / 9} />);

    flush();

    expect(ratioOf(container).style.getPropertyValue("--ratio")).toBe(
      String(16 / 9),
    );
  });

  it("ratio 是必填 prop，不同取值都如实写入", () => {
    // 类型上 `ratio` 必填（BaseAspectRatioProps.ratio），没有默认值
    const { container } = render(() => <AspectRatio ratio={1} />);

    flush();

    expect(ratioOf(container).style.getPropertyValue("--ratio")).toBe("1");
  });

  it("用户 style 与 --ratio 合并，不被兼容覆盖", () => {
    const { container } = render(() => (
      <AspectRatio ratio={16 / 9} style={{ "max-width": "320px" }} />
    ));
    const el = ratioOf(container);

    flush();

    expect(el.style.getPropertyValue("--ratio")).toBe(String(16 / 9));
    flush();
    expect(el.style.getPropertyValue("max-width")).toBe("320px");
  });

  it("用户 style 里的 --ratio 不能覆盖 ratio prop", () => {
    const { container } = render(() => (
      <AspectRatio ratio={16 / 9} style={{ "--ratio": 1 }} />
    ));

    flush();

    expect(ratioOf(container).style.getPropertyValue("--ratio")).toBe(
      String(16 / 9),
    );
  });

  it("渲染 children", () => {
    const { container } = render(() => (
      <AspectRatio ratio={4 / 3}>
        <img src="/a.png" alt="图" />
      </AspectRatio>
    ));

    flush();

    expect(ratioOf(container).querySelector("img")).not.toBeNull();
  });

  it("合并 class 与 classList 并透传其余属性", () => {
    const { container } = render(() => (
      <AspectRatio
        ratio={16 / 9}
        class={["my-ratio", { "is-wide": true }]}
        id="r"
      />
    ));
    const el = ratioOf(container);

    flush();

    expect(el.className).toContain("my-ratio");
    flush();
    expect(el.className).toContain("is-wide");
    flush();
    expect(el.id).toBe("r");
  });
});
