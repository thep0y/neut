import { fireEvent, render } from "@solidjs/testing-library";
import { Show, createEffect, createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Field } from "~/components/field/Field/Field";
import { useOptionalFieldContext } from "~/components/field/Field/Field.context";
import { FieldDescription } from "~/components/field/FieldDescription/FieldDescription";
import { FieldError } from "~/components/field/FieldError/FieldError";
import { FieldLabel } from "~/components/field/FieldLabel/FieldLabel";
import { Input } from "~/components/input/Input";
import { Checkbox } from "~/components/checkbox/Checkbox/Checkbox";
import { Switch } from "~/components/switch/Switch";
import { Textarea } from "~/components/textarea/Textarea";

function control(): HTMLInputElement {
  return document.querySelector("input") as HTMLInputElement;
}

function label(): HTMLLabelElement {
  return document.querySelector("label") as HTMLLabelElement;
}

function fieldRoot(): HTMLElement {
  return document.querySelector('[data-slot="field"]') as HTMLElement;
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
    expect(view.container.querySelector('[data-slot="field"]')).toHaveAttribute(
      "data-invalid",
      "true",
    );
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

  it("Field 内 Checkbox 也能接 label/description/error，并可点击标签切换", () => {
    const view = render(() => (
      <Field>
        <FieldLabel>接受条款</FieldLabel>
        <Checkbox />
        <FieldDescription>请阅读条款。</FieldDescription>
        <FieldError errors={[{ message: "必选" }]} />
      </Field>
    ));
    flush();

    const input = document.querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    const box = view.container.querySelector(
      '[data-slot="checkbox"]',
    ) as HTMLElement;
    const description = view.container.querySelector(
      '[data-slot="field-description"]',
    )!;
    const error = view.container.querySelector('[data-slot="field-error"]')!;

    expect(label().htmlFor).toBe(input.id);
    expect(box).toHaveAttribute(
      "aria-describedby",
      `${description.id} ${error.id}`,
    );
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(view.container.querySelector('[data-slot="field"]')).toHaveAttribute(
      "data-invalid",
      "true",
    );

    fireEvent.click(label());
    flush();
    expect(input.checked).toBe(true);
  });

  it("多个控件交替卸载时只清自己的 control id", () => {
    const [showSecond, setShowSecond] = createSignal(false);
    render(() => (
      <Field>
        <FieldLabel>选择</FieldLabel>
        <Checkbox id="first-control" />
        <Show when={showSecond()}>
          <Checkbox id="second-control" />
        </Show>
      </Field>
    ));

    flush();
    expect(label().htmlFor).toBe("first-control");

    setShowSecond(true);
    flush();
    expect(label().htmlFor).toBe("second-control");

    setShowSecond(false);
    flush();
    expect(label().htmlFor).toBe("first-control");
  });

  it("Field 内 Switch 也能接 label/description/error", () => {
    const view = render(() => (
      <Field>
        <FieldLabel>通知</FieldLabel>
        <Switch />
        <FieldDescription>开启后会收到提醒。</FieldDescription>
        <FieldError errors={[{ message: "必选" }]} />
      </Field>
    ));
    flush();

    const input = document.querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    const sw = view.container.querySelector(
      '[data-slot="switch"]',
    ) as HTMLElement;
    const description = view.container.querySelector(
      '[data-slot="field-description"]',
    )!;
    const error = view.container.querySelector('[data-slot="field-error"]')!;

    expect(label().htmlFor).toBe(input.id);
    expect(sw).toHaveAttribute(
      "aria-describedby",
      `${description.id} ${error.id}`,
    );
    expect(sw).toHaveAttribute("aria-invalid", "true");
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

  it("多个 FieldDescription 与 FieldError 都并入 describedby，卸载其一不影响其余", () => {
    const [showSecond, setShowSecond] = createSignal(true);
    const view = render(() => (
      <Field>
        <FieldLabel>邮箱</FieldLabel>
        <Input />
        <FieldDescription>第一段说明</FieldDescription>
        <Show when={showSecond()}>
          <FieldDescription>第二段说明</FieldDescription>
        </Show>
        <FieldError errors={[{ message: "错误一" }]} />
        <FieldError errors={[{ message: "错误二" }]} />
      </Field>
    ));
    const input = control();

    flush();

    const descriptions = Array.from(
      view.container.querySelectorAll('[data-slot="field-description"]'),
    );
    const errors = Array.from(
      view.container.querySelectorAll('[data-slot="field-error"]'),
    );
    expect(descriptions).toHaveLength(2);
    expect(input).toHaveAttribute(
      "aria-describedby",
      [...descriptions, ...errors].map((el) => el.id).join(" "),
    );

    setShowSecond(false);
    flush();

    expect(input).toHaveAttribute(
      "aria-describedby",
      [descriptions[0]!.id, ...errors.map((el) => el.id)].join(" "),
    );
  });
});

describe("Field - 禁用态自动聚合", () => {
  it("Input disabled 时 Field 根输出 data-disabled，signal 切换后出现/消失，未禁用时无该属性", () => {
    const [disabled, setDisabled] = createSignal(false);
    render(() => (
      <Field>
        <FieldLabel>邮箱</FieldLabel>
        <Input disabled={disabled()} />
      </Field>
    ));
    const root = fieldRoot();

    flush();
    expect(root).not.toHaveAttribute("data-disabled");

    setDisabled(true);
    flush();
    expect(root).toHaveAttribute("data-disabled", "true");

    setDisabled(false);
    flush();
    expect(root).not.toHaveAttribute("data-disabled");
  });

  it("Checkbox disabled 时 Field 根输出 data-disabled", () => {
    render(() => (
      <Field>
        <FieldLabel>接受条款</FieldLabel>
        <Checkbox disabled />
      </Field>
    ));

    flush();

    expect(fieldRoot()).toHaveAttribute("data-disabled", "true");
  });

  it("Switch disabled 时 Field 根输出 data-disabled", () => {
    render(() => (
      <Field>
        <FieldLabel>通知</FieldLabel>
        <Switch disabled />
      </Field>
    ));

    flush();

    expect(fieldRoot()).toHaveAttribute("data-disabled", "true");
  });

  it("Textarea disabled 时 Field 根输出 data-disabled", () => {
    render(() => (
      <Field>
        <FieldLabel>备注</FieldLabel>
        <Textarea disabled />
      </Field>
    ));

    flush();

    expect(fieldRoot()).toHaveAttribute("data-disabled", "true");
  });

  it("多个控件任一 disabled 即输出，取消禁用或卸载后恢复", () => {
    const [inputDisabled, setInputDisabled] = createSignal(false);
    const [checkboxDisabled, setCheckboxDisabled] = createSignal(true);
    const [showCheckbox, setShowCheckbox] = createSignal(true);
    render(() => (
      <Field>
        <FieldLabel>设置</FieldLabel>
        <Input disabled={inputDisabled()} />
        <Show when={showCheckbox()}>
          <Checkbox disabled={checkboxDisabled()} />
        </Show>
      </Field>
    ));
    const root = fieldRoot();

    flush();
    expect(root).toHaveAttribute("data-disabled", "true");

    setCheckboxDisabled(false);
    flush();
    expect(root).not.toHaveAttribute("data-disabled");

    setInputDisabled(true);
    flush();
    expect(root).toHaveAttribute("data-disabled", "true");

    setInputDisabled(false);
    setCheckboxDisabled(true);
    flush();
    expect(root).toHaveAttribute("data-disabled", "true");

    setShowCheckbox(false);
    flush();
    expect(root).not.toHaveAttribute("data-disabled");
  });

  it("调用方显式 data-disabled=true 在无禁用控件时仍透传", () => {
    render(() => (
      <Field data-disabled="true">
        <FieldLabel>邮箱</FieldLabel>
        <Input />
      </Field>
    ));

    flush();

    expect(fieldRoot()).toHaveAttribute("data-disabled", "true");
  });

  it("调用方显式 data-disabled=false 可覆盖自动聚合的 true", () => {
    render(() => (
      <Field data-disabled="false">
        <FieldLabel>邮箱</FieldLabel>
        <Input disabled />
      </Field>
    ));

    flush();

    expect(fieldRoot()).toHaveAttribute("data-disabled", "false");
  });

  it("兼容只传 id 的旧 registerControl 调用：默认未禁用并参与 label 关联", () => {
    function LegacyControl() {
      const field = useOptionalFieldContext();
      createEffect(
        () => "legacy-control",
        (next) => {
          field?.registerControl(next);
          return () => field?.unregisterControl(next);
        },
      );
      return null;
    }
    render(() => (
      <Field>
        <FieldLabel>旧控件</FieldLabel>
        <LegacyControl />
      </Field>
    ));

    flush();

    expect(label().htmlFor).toBe("legacy-control");
    expect(fieldRoot()).not.toHaveAttribute("data-disabled");
  });
});
