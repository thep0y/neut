import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Progress } from "~/components/progress/Progress/Progress";
import { ProgressLabel } from "~/components/progress/ProgressLabel/ProgressLabel";
import { createSignal, flush, Show } from "solid-js";

/** ProgressLabel：进度条旁边的说明文字。 */
describe("ProgressLabel", () => {
  it("渲染 span 并带 data-slot=progress-label", () => {
    const { container } = render(() => (
      <Progress value={10}>
        <ProgressLabel>上传中</ProgressLabel>
      </Progress>
    ));
    const label = container.querySelector("[data-slot='progress-label']");

    flush();

    expect(label?.tagName).toBe("SPAN");
    flush();
    expect(label?.textContent).toBe("上传中");
  });

  it("合并类名与 classList 并透传其余属性", () => {
    const { container } = render(() => (
      <Progress value={10}>
        <ProgressLabel class={["my-label", { muted: true }]} id="l" />
      </Progress>
    ));
    const label = container.querySelector("[data-slot='progress-label']")!;

    flush();

    expect(label.className).toContain("my-label");
    flush();
    expect(label.className).toContain("muted");
    flush();
    expect(label.id).toBe("l");
  });

  it("Provider 根通过 ProgressLabel 自动获得 aria-labelledby", () => {
    const { container } = render(() => (
      <Progress value={10}>
        <ProgressLabel>上传中</ProgressLabel>
      </Progress>
    ));
    const progress = container.querySelector(
      '[data-slot="progress"]',
    ) as HTMLElement;
    const label = container.querySelector(
      '[data-slot="progress-label"]',
    ) as HTMLElement;

    flush();

    expect(label.id).not.toBe("");
    expect(progress).toHaveAttribute("aria-labelledby", label.id);
    expect(progress).toHaveAccessibleName("上传中");
  });

  it("根已有 aria-label 时不再自动设置 aria-labelledby", () => {
    const { container } = render(() => (
      <Progress value={10} aria-label="上传进度">
        <ProgressLabel>上传中</ProgressLabel>
      </Progress>
    ));
    const progress = container.querySelector(
      '[data-slot="progress"]',
    ) as HTMLElement;

    flush();

    expect(progress).toHaveAttribute("aria-label", "上传进度");
    expect(progress).not.toHaveAttribute("aria-labelledby");
  });

  it("根显式 aria-labelledby 优先于自动标签", () => {
    const { container } = render(() => (
      <Progress value={10} aria-labelledby="custom-label">
        <ProgressLabel>上传中</ProgressLabel>
      </Progress>
    ));
    const progress = container.querySelector(
      '[data-slot="progress"]',
    ) as HTMLElement;

    flush();

    expect(progress).toHaveAttribute("aria-labelledby", "custom-label");
  });

  it("ProgressLabel 卸载后清除自动的 aria-labelledby", () => {
    const [show, setShow] = createSignal(true);
    const { container } = render(() => (
      <Progress value={10}>
        <Show when={show()}>
          <ProgressLabel>上传中</ProgressLabel>
        </Show>
      </Progress>
    ));
    const progress = container.querySelector(
      '[data-slot="progress"]',
    ) as HTMLElement;

    flush();
    expect(progress).toHaveAttribute("aria-labelledby");

    setShow(false);
    flush();
    expect(progress).not.toHaveAttribute("aria-labelledby");
  });
});
