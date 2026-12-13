import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Avatar } from "~/components/avatar/Avatar/Avatar";
import { AvatarFallback } from "~/components/avatar/AvatarFallback/AvatarFallback";
import { AvatarImage } from "~/components/avatar/AvatarImage/AvatarImage";
import { flush } from "solid-js";

/**
 * AvatarImage：图片加载失败时把自己从 DOM 移除（由 AvatarFallback 接管），
 * 也就是"图片能加载就显示图片，加载失败显示 fallback"。
 */
function imageOf(container: HTMLElement): HTMLImageElement | null {
  return container.querySelector('[data-slot="avatar-image"]');
}

describe("AvatarImage", () => {
  it("默认渲染 img，alt 缺省时为空（装饰图片）", () => {
    const { container } = render(() => (
      <Avatar>
        <AvatarImage src="/a.png" />
      </Avatar>
    ));
    const image = imageOf(container)!;

    flush();

    expect(image.tagName).toBe("IMG");
    flush();
    expect(image.getAttribute("alt")).toBe("");
    flush();
    expect(image.getAttribute("src")).toBe("/a.png");
  });

  it("alt 可覆盖，class / classList 合并", () => {
    const { container } = render(() => (
      <Avatar>
        <AvatarImage
          src="/a.png"
          alt="头像"
          class={["my-img", { "is-square": true }]}
        />
      </Avatar>
    ));
    const image = imageOf(container)!;

    flush();

    expect(image.getAttribute("alt")).toBe("头像");
    flush();
    expect(image.className).toContain("my-img");
    flush();
    expect(image.className).toContain("is-square");
  });

  it("加载失败后移除图片并显示 fallback", () => {
    const { container } = render(() => (
      <Avatar>
        <AvatarImage src="/broken.png" alt="头像" />
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>
    ));

    flush();

    expect(imageOf(container)).not.toBeNull();

    fireEvent.error(imageOf(container)!);

    flush();

    expect(imageOf(container)).toBeNull();
    flush();
    expect(
      container.querySelector('[data-slot="avatar-fallback"]')?.textContent,
    ).toBe("AB");
  });

  it("用户 onError 仍被调用，同时保留内部失败回退", () => {
    const onError = vi.fn();
    const { container } = render(() => (
      <Avatar>
        <AvatarImage src="/broken.png" alt="头像" onError={onError} />
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>
    ));

    flush();
    fireEvent.error(imageOf(container)!);
    flush();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(imageOf(container)).toBeNull();
    expect(
      container.querySelector('[data-slot="avatar-fallback"]')?.textContent,
    ).toBe("AB");
  });

  it("失败后 src 换成好图会复位失败态并重新显示图片", () => {
    const [src, setSrc] = createSignal("/broken.png");
    const { container } = render(() => (
      <Avatar>
        <AvatarImage src={src()} alt="头像" />
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>
    ));

    flush();
    fireEvent.error(imageOf(container)!);
    flush();
    expect(imageOf(container)).toBeNull();

    setSrc("/fixed.png");
    flush();

    expect(imageOf(container)).not.toBeNull();
    flush();
    expect(imageOf(container)?.getAttribute("src")).toBe("/fixed.png");
  });

  it("图片存在期间 fallback 让位（不渲染）", () => {
    const { container } = render(() => (
      <Avatar>
        <AvatarImage src="/a.png" />
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>
    ));

    flush();

    expect(container.querySelector('[data-slot="avatar-fallback"]')).toBeNull();
  });

  it("透传其余属性", () => {
    const { container } = render(() => (
      <Avatar>
        <AvatarImage src="/a.png" loading="lazy" data-custom="1" />
      </Avatar>
    ));
    const image = imageOf(container)!;

    flush();

    expect(image.getAttribute("loading")).toBe("lazy");
    flush();
    expect(image.getAttribute("data-custom")).toBe("1");
  });
});
