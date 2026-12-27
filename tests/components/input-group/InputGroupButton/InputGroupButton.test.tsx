import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { InputGroupButton } from "~/components/input-group/InputGroupButton/InputGroupButton";
import { flush } from "solid-js";

/**
 * InputGroupButton：输入框内的小按钮。默认 `type="button"` / `variant="ghost"` /
 * `size="xs"`；只有图标没有文字时走 iconSize 变体（正方形、无内边距）。
 */
describe("InputGroupButton", () => {
  it("默认渲染 button，size 映射到 data-size，variant 体现在类名上", () => {
    const { container } = render(() => (
      <InputGroupButton>点我</InputGroupButton>
    ));
    const button = container.querySelector<HTMLButtonElement>(
      '[data-slot="button"]',
    );

    flush();

    expect(button?.tagName).toBe("BUTTON");
    flush();
    expect(button?.type).toBe("button");
    flush();
    expect(button?.getAttribute("data-size")).toBe("xs");
    // Button 不输出 data-variant，变体由类名表达
    flush();
    expect(button?.className).toContain("hover:bg-muted");
  });

  it("有文字时用普通 size 变体（不套 iconSize）", () => {
    const { container } = render(() => (
      <InputGroupButton icon={<svg />}>文字</InputGroupButton>
    ));
    const className = container.querySelector<HTMLElement>(
      '[data-slot="button"]',
    )?.className;

    flush();

    expect(className).toContain("px-1.5");
    flush();
    expect(className).not.toContain("size-6");
  });

  it("只有图标时自动套 iconSize 变体", () => {
    const { container } = render(() => <InputGroupButton icon={<svg />} />);
    const className = container.querySelector<HTMLElement>(
      '[data-slot="button"]',
    )?.className;

    flush();

    expect(className).toContain("size-6");
    flush();
    expect(className).toContain("p-0");
  });

  it("size 可覆盖，并影响图标态的尺寸变体", () => {
    const withText = render(() => (
      <InputGroupButton size="sm">文字</InputGroupButton>
    ));
    flush();
    expect(
      withText.container
        .querySelector<HTMLElement>('[data-slot="button"]')
        ?.getAttribute("data-size"),
    ).toBe("sm");

    const iconOnly = render(() => (
      <InputGroupButton size="sm" icon={<svg />} />
    ));
    const iconClassName = iconOnly.container.querySelector<HTMLElement>(
      '[data-slot="button"]',
    )?.className;
    flush();
    expect(iconClassName).toContain("size-8");
  });

  it("variant 可覆盖，并透传 class / classList 与其余属性", () => {
    const { container } = render(() => (
      <InputGroupButton
        variant="outline"
        class={["my-btn", { "is-active": true }]}
        aria-label="复制"
        disabled
      />
    ));
    const button = container.querySelector<HTMLButtonElement>(
      '[data-slot="button"]',
    );

    flush();

    expect(button?.className).toContain("border-border");
    flush();
    expect(button?.className).toContain("my-btn");
    flush();
    expect(button?.className).toContain("is-active");
    flush();
    expect(button?.getAttribute("aria-label")).toBe("复制");
    flush();
    expect(button?.disabled).toBe(true);
  });

  it("点击会调用调用方的 onClick", () => {
    let clicked = 0;
    const { container } = render(() => (
      <InputGroupButton onClick={() => (clicked += 1)}>点我</InputGroupButton>
    ));

    container.querySelector<HTMLButtonElement>('[data-slot="button"]')?.click();

    flush();

    expect(clicked).toBe(1);
  });

  it("variant/type/component 显式 undefined 时仍保留 ghost/button 默认值", () => {
    const { container } = render(() => (
      <InputGroupButton
        variant={undefined}
        type={undefined}
        component={undefined}
      >
        点我
      </InputGroupButton>
    ));
    const button = container.querySelector<HTMLButtonElement>(
      '[data-slot="button"]',
    );

    flush();

    expect(button?.type).toBe("button");
    expect(button?.className).toContain("hover:bg-muted");
  });

  it("type=submit 透传到 Button", () => {
    const { container } = render(() => (
      <InputGroupButton type="submit">提交</InputGroupButton>
    ));

    expect(
      container.querySelector<HTMLButtonElement>('[data-slot="button"]')?.type,
    ).toBe("submit");
  });
});
