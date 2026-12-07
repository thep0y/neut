import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Field } from "~/components/field/Field/Field";
import { FieldDescription } from "~/components/field/FieldDescription/FieldDescription";
import { FieldError } from "~/components/field/FieldError/FieldError";
import { FieldLabel } from "~/components/field/FieldLabel/FieldLabel";
import { Input } from "~/components/input/Input";

function control(): HTMLInputElement {
  return document.querySelector("input") as HTMLInputElement;
}

function label(): HTMLLabelElement {
  return document.querySelector("label") as HTMLLabelElement;
}

describe("Field - 自动 ARIA 关联", () => {
  it("把 label、description 与 Input 自动串起来", () => {
    const view = render(() => (
      <Field>
        <FieldLabel>邮箱</FieldLabel>
        <Input />
        <FieldDescription>我们不会公开你的邮箱。</FieldDescription>
      </Field>
    ));
    const input = control();
    const description = view.container.querySelector(
      '[data-slot="field-description"]',
    )!;

    flush();

    expect(label().htmlFor).toBe(input.id);
    expect(input).toHaveAttribute("aria-labelledby", label().id);
    expect(input).toHaveAttribute("aria-describedby", description.id);
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("错误出现时标记 aria-invalid，并追加 error 到 describedby", () => {
    const view = render(() => (
      <Field>
        <FieldLabel>邮箱</FieldLabel>
        <Input />
        <FieldError errors={[{ message: "必填" }]} />
      </Field>
    ));
    const input = control();
    const error = view.container.querySelector('[data-slot="field-error"]')!;

    flush();

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toBe(error.id);
    expect(error).toHaveAttribute("role", "alert");
  });

  it("错误移除后清理 aria-invalid 与 describedby", () => {
    const [errors, setErrors] = createSignal([{ message: "必填" }]);
    render(() => (
      <Field>
        <FieldLabel>邮箱</FieldLabel>
        <Input />
        <FieldError errors={errors()} />
      </Field>
    ));
    const input = control();

    flush();
    expect(input).toHaveAttribute("aria-invalid", "true");

    setErrors([]);
    flush();

    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("FieldLabel 的自定义 id 会被复用并作为 labelledby 目标", () => {
    render(() => (
      <Field>
        <FieldLabel id="email-label">邮箱</FieldLabel>
        <Input />
      </Field>
    ));
    const input = control();

    flush();

    expect(label()).toHaveAttribute("id", "email-label");
    expect(input).toHaveAttribute("aria-labelledby", "email-label");
  });

  it("调用方传入的 Input id 会同步到 label 的 for", () => {
    render(() => (
      <Field>
        <FieldLabel>邮箱</FieldLabel>
        <Input id="email" />
      </Field>
    ));
    const input = control();

    flush();

    expect(input.id).toBe("email");
    expect(label().htmlFor).toBe("email");
    expect(input).toHaveAttribute("aria-labelledby", label().id);
  });
});
