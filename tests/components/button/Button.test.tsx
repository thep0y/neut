import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { Button } from "~/components/button/Button";

describe("Button", () => {
  it("默认渲染 button 并合并 variant/size/class", () => {
    const { container } = render(() => (
      <Button variant="outline" size="sm" class="extra">
        保存
      </Button>
    ));
    const button = container.querySelector("button")!;

    expect(button.getAttribute("data-slot")).toBe("button");
    expect(button.className).toContain("extra");
    expect(button.textContent).toContain("保存");
  });

  it("不再生成无用的默认 id", () => {
    const { container } = render(() => <Button>保存</Button>);

    expect(container.querySelector("button")).not.toHaveAttribute("id");
  });

  it("type 显式 undefined 时仍为 button，且允许覆盖为 submit", () => {
    const { container } = render(() => (
      <form>
        <Button type={undefined}>默认</Button>
        <Button type="submit">提交</Button>
      </form>
    ));
    const buttons = container.querySelectorAll("button");

    expect(buttons[0]?.type).toBe("button");
    expect(buttons[1]?.type).toBe("submit");
  });

  it("component 显式 undefined 时仍渲染 button", () => {
    const { container } = render(() => (
      <Button component={undefined}>保存</Button>
    ));

    expect(container.querySelector("button")).not.toBeNull();
  });

  it("variant 与 size 显式 undefined 时保留默认样式", () => {
    const { container } = render(() => (
      <Button variant={undefined} size={undefined}>
        保存
      </Button>
    ));
    const className = container.querySelector("button")?.className ?? "";

    expect(className).toContain("bg-primary");
    expect(className).toContain("h-8");
  });

  it("调用方可以覆盖 data-slot", () => {
    const { container } = render(() => (
      <Button data-slot="custom-trigger">保存</Button>
    ));

    expect(
      container.querySelector("[data-slot='custom-trigger']"),
    ).not.toBeNull();
  });

  it("icon-only 用 aria-label 命名，不再渲染重复的 sr-only 文本", () => {
    const { getByRole, container } = render(() => (
      <Button icon={<span data-testid="icon" />} aria-label="关闭" />
    ));

    expect(getByRole("button", { name: "关闭" })).not.toBeNull();
    expect(container.querySelector(".sr-only")).toBeNull();
  });

  it("component=a 时渲染锚点并透传 href", () => {
    const { container } = render(() => (
      <Button component="a" href="/docs">
        文档
      </Button>
    ));
    const anchor = container.querySelector("a")!;

    expect(anchor.getAttribute("href")).toBe("/docs");
  });

  it("点击调用调用方 onClick，disabled 时不触发", () => {
    const onClick = vi.fn();
    const { container } = render(() => <Button onClick={onClick}>提交</Button>);

    fireEvent.click(container.querySelector("button")!);
    expect(onClick).toHaveBeenCalledTimes(1);

    const { container: disabledBox } = render(() => (
      <Button disabled onClick={onClick}>
        不可用
      </Button>
    ));
    fireEvent.click(disabledBox.querySelector("button")!);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("icon 通过 data-icon 标记位置", () => {
    const { container } = render(() => (
      <Button icon={<span data-testid="icon" />} iconPosition="right">
        图标
      </Button>
    ));

    expect(
      container.querySelector('[data-icon="inline-end"] [data-testid="icon"]'),
    ).not.toBeNull();
  });
});
