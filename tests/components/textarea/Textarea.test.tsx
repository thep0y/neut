import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { Textarea } from "~/components/textarea/Textarea";

describe("Textarea", () => {
  it("输出 data-slot、placeholder 与合并 class", () => {
    const { container } = render(() => (
      <Textarea placeholder="备注" class="min-h-24" />
    ));
    const textarea = container.querySelector("textarea")!;

    expect(textarea.getAttribute("data-slot")).toBe("textarea");
    expect(textarea.getAttribute("placeholder")).toBe("备注");
    expect(textarea.className).toContain("min-h-24");
  });

  it("输入触发调用方 onInput，disabled 时不可编辑", () => {
    const onInput = vi.fn();
    const { container } = render(() => <Textarea onInput={onInput} />);
    const textarea = container.querySelector("textarea")!;

    fireEvent.input(textarea, { target: { value: "hello" } });
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(textarea.value).toBe("hello");

    const { container: disabledBox } = render(() => (
      <Textarea disabled value="readonly" />
    ));
    expect(disabledBox.querySelector("textarea")).toBeDisabled();
  });
});
