import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { Textarea } from "~/components/textarea/Textarea";
import { Field } from "~/components/field/Field/Field";
import { FieldLabel } from "~/components/field/FieldLabel/FieldLabel";
import { FieldDescription } from "~/components/field/FieldDescription/FieldDescription";
import { FieldError } from "~/components/field/FieldError/FieldError";
import { createSignal, flush } from "solid-js";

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

  it("保留调用方传入的 id", () => {
    const { container } = render(() => <Textarea id="note" />);

    flush();

    expect(container.querySelector("textarea")).toHaveAttribute("id", "note");
  });

  it("onValueChange 收到字符串值与原生事件", () => {
    const onValueChange = vi.fn();
    const { container } = render(() => (
      <Textarea onValueChange={onValueChange} />
    ));

    fireEvent.input(container.querySelector("textarea")!, {
      target: { value: "备注" },
    });

    expect(onValueChange).toHaveBeenCalledWith("备注", expect.any(Event));
  });

  it("受控父组件拒绝新值时把 DOM 复位到 value", () => {
    const { container } = render(() => (
      <Textarea value="固定值" onValueChange={() => undefined} />
    ));
    const textarea = container.querySelector("textarea")!;

    flush();
    expect(textarea.value).toBe("固定值");

    fireEvent.input(textarea, { target: { value: "被拒绝" } });
    flush();

    expect(textarea.value).toBe("固定值");
  });

  it("受控父组件采纳新值时保留输入内容", () => {
    const [value, setValue] = createSignal("旧值");
    const { container } = render(() => (
      <Textarea value={value()} onValueChange={(next) => setValue(next)} />
    ));
    const textarea = container.querySelector("textarea")!;

    flush();

    fireEvent.input(textarea, { target: { value: "新值" } });

    flush();
    expect(value()).toBe("新值");
    expect(textarea.value).toBe("新值");
  });

  it("在 Field 内自动接 label/description/error 的 ARIA", () => {
    const { container } = render(() => (
      <Field>
        <FieldLabel>备注</FieldLabel>
        <Textarea />
        <FieldDescription>补充说明</FieldDescription>
        <FieldError errors={[{ message: "必填" }]} />
      </Field>
    ));
    const textarea = container.querySelector("textarea")!;
    const label = container.querySelector("label")!;
    const description = container.querySelector(
      '[data-slot="field-description"]',
    )!;
    const error = container.querySelector('[data-slot="field-error"]')!;

    flush();

    expect(textarea.id).toBe(label.htmlFor);
    expect(textarea).toHaveAttribute("aria-labelledby", label.id);
    expect(textarea.getAttribute("aria-describedby")).toContain(description.id);
    expect(textarea.getAttribute("aria-describedby")).toContain(error.id);
    expect(textarea).toHaveAttribute("aria-invalid", "true");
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
