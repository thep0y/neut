import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Progress } from "~/components/progress/Progress/Progress";
import { ProgressLabel } from "~/components/progress/ProgressLabel/ProgressLabel";
import { flush } from "solid-js";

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
});
