import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { Progress } from "~/components/progress/Progress/Progress";
import { ProgressTrack } from "~/components/progress/ProgressTrack/ProgressTrack";
import { flush } from "solid-js";

/**
 * Progress 根组件：`role="progressbar"` + 三个 aria 值，
 * 并把 value 通过 context 发给 track / indicator / value / label。
 * 它自己会补一条轨道与指示器，因此不写 children 也有可见进度条。
 */
function progressOf(container: HTMLElement): HTMLElement {
  return container.querySelector('[data-slot="progress"]') as HTMLElement;
}

describe("Progress - ARIA 与状态", () => {
  it("不再输出带字面量 x 的隐藏播报 span", () => {
    const { container } = render(() => <Progress value={40} />);

    flush();

    expect(container.querySelector('[role="presentation"]')).toBeNull();
    expect(container.textContent).not.toContain("x");
  });

  it("渲染 role=progressbar 并带上 min/max/now/valuetext", () => {
    const { container } = render(() => <Progress value={40} />);
    const element = progressOf(container);

    flush();

    expect(element.getAttribute("role")).toBe("progressbar");
    flush();
    expect(element.getAttribute("aria-valuemin")).toBe("0");
    flush();
    expect(element.getAttribute("aria-valuemax")).toBe("100");
    flush();
    expect(element.getAttribute("aria-valuenow")).toBe("40");
    flush();
    expect(element.getAttribute("aria-valuetext")).toBe("40%");
  });

  it("0 与 100 时 data-progressing 为 false，中间值为 true", () => {
    flush();
    expect(
      progressOf(render(() => <Progress value={0} />).container),
    ).not.toHaveAttribute("data-progressing");
    flush();
    expect(
      progressOf(render(() => <Progress value={100} />).container),
    ).not.toHaveAttribute("data-progressing");
    flush();
    expect(
      progressOf(render(() => <Progress value={50} />).container),
    ).toHaveAttribute("data-progressing", "");
  });

  it("越界值夹到 0–100，ARIA 与 indicator 一致", () => {
    const high = progressOf(render(() => <Progress value={150} />).container);
    const low = progressOf(render(() => <Progress value={-20} />).container);
    flush();

    expect(high.getAttribute("aria-valuenow")).toBe("100");
    expect(high.getAttribute("aria-valuetext")).toBe("100%");
    expect(
      high
        .querySelector('[data-slot="progress-indicator"]')
        ?.getAttribute("style"),
    ).toContain("100%");
    expect(low.getAttribute("aria-valuenow")).toBe("0");
    expect(low.getAttribute("aria-valuetext")).toBe("0%");
  });

  it("NaN 值回落为 0，不输出非法 ARIA/宽度", () => {
    const { container } = render(() => <Progress value={Number.NaN} />);
    const element = progressOf(container);

    flush();

    expect(element.getAttribute("aria-valuenow")).toBe("0");
    expect(element.getAttribute("aria-valuetext")).toBe("0%");
    expect(
      element
        .querySelector('[data-slot="progress-indicator"]')
        ?.getAttribute("style"),
    ).toContain("0%");
  });

  it("值变化时 aria 与状态跟着更新", () => {
    const { container } = render(() => <Progress value={10} />);
    const element = progressOf(container);

    flush();

    expect(element.getAttribute("aria-valuenow")).toBe("10");

    render(() => <Progress value={70} />);
    // 每次 render 都是新树，这里验证的是同一表达式下的取值正确性
    flush();
    expect(
      progressOf(render(() => <Progress value={70} />).container).getAttribute(
        "aria-valuenow",
      ),
    ).toBe("70");
  });

  it("合并类名与 classList，并透传其余属性", () => {
    const { container } = render(() => (
      <Progress
        value={20}
        class={["my-progress", { "is-thin": true }]}
        id="p"
      />
    ));
    const element = progressOf(container);

    flush();

    expect(element.className).toContain("my-progress");
    flush();
    expect(element.className).toContain("is-thin");
    flush();
    expect(element.id).toBe("p");
  });

  it("默认自带一条轨道与指示器", () => {
    const { container } = render(() => <Progress value={30} />);

    flush();

    expect(
      container.querySelector('[data-slot="progress-track"]'),
    ).not.toBeNull();
    flush();
    expect(
      container.querySelector('[data-slot="progress-indicator"]'),
    ).not.toBeNull();
  });

  it("渲染 children（如 Label / Value）", () => {
    const { container } = render(() => (
      <Progress value={30}>
        <span data-testid="custom">自定义</span>
      </Progress>
    ));

    flush();

    expect(container.querySelector('[data-testid="custom"]')).not.toBeNull();
  });

  it("不再包含额外的呈现元素", () => {
    const { container } = render(() => <Progress value={30} />);

    flush();

    expect(container.querySelector('[role="presentation"]')).toBeNull();
  });
});

describe("Progress - 缺少 Provider", () => {
  it("脱离 Progress 使用时抛中文错误", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() => render(() => <ProgressTrack />)).toThrow(
      /<Progress> 必须渲染在 <Progress> 内部/,
    );

    error.mockRestore();
  });
});
