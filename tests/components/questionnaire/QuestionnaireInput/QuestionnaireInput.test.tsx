import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { Questionnaire } from "~/components/questionnaire/Questionnaire";
import { QuestionnaireInput } from "~/components/questionnaire/QuestionnaireInput";
import { QuestionnaireItem } from "~/components/questionnaire/QuestionnaireItem";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";

/**
 * QuestionnaireInput：自由作答输入。未选中时用 `form=""` 排除在表单之外、
 * 不带 name；选中（有默认值/受控值/用户输入）后才以 name 参与 FormData。
 */
function wrapper() {
  return document.querySelector(
    '[data-slot="questionnaire-input-wrapper"]',
  ) as HTMLElement;
}

function input() {
  return document.querySelector(
    '[data-slot="questionnaire-input"]',
  ) as HTMLInputElement;
}

function form() {
  return document.querySelector(
    '[data-slot="questionnaire"]',
  ) as HTMLFormElement;
}

function renderInput(options: {
  input?: {
    type?:
      | "text"
      | "number"
      | "email"
      | "password"
      | "date"
      | "search"
      | "tel"
      | "url";
    defaultValue?: string;
    value?: string;
    disabled?: boolean;
    onChange?: (event: Event) => void;
    id?: string;
    classList?: Record<string, boolean>;
    class?: any;
    placeholder?: string;
  };
  item?: {
    required?: boolean;
    disabled?: boolean;
    invalid?: boolean;
  };
  children?: JSX.Element;
}) {
  return render(() => (
    <Questionnaire>
      <QuestionnaireItem name="q1" {...options.item}>
        <QuestionnaireInput
          aria-label="自由作答"
          type={options.input?.type}
          defaultValue={options.input?.defaultValue}
          value={options.input?.value}
          disabled={options.input?.disabled}
          onChange={options.input?.onChange}
          id={options.input?.id}
          class={[options.input?.class, options.input?.classList]}
          placeholder={options.input?.placeholder}
        />
        {options.children}
      </QuestionnaireItem>
    </Questionnaire>
  ));
}

describe("QuestionnaireInput - 渲染与可访问性", () => {
  it("默认渲染 text 输入并带 wrapper/input 两个 data-slot", () => {
    renderInput({});

    flush();

    expect(input().type).toBe("text");
    flush();
    expect(wrapper().tagName).toBe("DIV");
    flush();
    expect(input()).toHaveAttribute("aria-label", "自由作答");
    flush();
    expect(input().id).not.toBe("");
  });

  it("type prop 覆盖默认类型", () => {
    renderInput({ input: { type: "email" } });

    flush();

    expect(input().type).toBe("email");
  });

  it("透传 placeholder 等其余属性", () => {
    renderInput({ input: { placeholder: "请输入" } });

    flush();

    expect(input()).toHaveAttribute("placeholder", "请输入");
  });

  it("保留调用方传入的 id，外部 label 可关联到输入框", () => {
    renderInput({
      input: { id: "email" },
      children: <label for="email">邮箱</label>,
    });

    flush();

    expect(input()).toHaveAttribute("id", "email");
    expect(document.querySelector("label")?.control).toBe(input());
  });
});

describe("QuestionnaireInput - 选中与 FormData 参与", () => {
  it("未作答时 data-empty、form='' 排除在表单外、无 name", () => {
    renderInput({});

    flush();

    expect(input()).toHaveAttribute("data-empty");
    flush();
    expect(input()).not.toHaveAttribute("data-filled");
    flush();
    expect(input()).toHaveAttribute("form", "");
    flush();
    expect(input()).not.toHaveAttribute("name");
    flush();
    expect(input()).not.toHaveAttribute("aria-keyshortcuts");
  });

  it("defaultValue 非空时初始即为已作答：data-filled、带 name、defaultValue 写入 DOM", () => {
    renderInput({ input: { defaultValue: "已有内容" } });

    flush();

    expect(input()).toHaveAttribute("data-filled");
    flush();
    expect(input()).not.toHaveAttribute("data-empty");
    flush();
    expect(input()).toHaveAttribute("name", "q1");
    flush();
    expect(input()).not.toHaveAttribute("form");
    flush();
    expect(input().defaultValue).toBe("已有内容");
    flush();
    expect(input().value).toBe("已有内容");
    flush();
    expect(input()).toHaveAttribute("aria-keyshortcuts", "Enter");
  });

  it("空白 defaultValue 视为未作答", () => {
    renderInput({ input: { defaultValue: "   " } });

    flush();

    expect(input()).toHaveAttribute("data-empty");
    flush();
    expect(input()).not.toHaveAttribute("name");
  });

  it("受控 value 非空时显示值并参与表单", () => {
    renderInput({ input: { value: "受控值" } });

    flush();

    expect(input().value).toBe("受控值");
    flush();
    expect(input()).toHaveAttribute("data-filled");
    flush();
    expect(input()).toHaveAttribute("name", "q1");
  });

  it("受控 value 为空串时不参与表单", () => {
    renderInput({ input: { value: "" } });

    flush();

    expect(input().value).toBe("");
    flush();
    expect(input()).toHaveAttribute("data-empty");
    flush();
    expect(input()).not.toHaveAttribute("name");
  });
});

describe("QuestionnaireInput - 禁用、无效与交互", () => {
  it("题目 disabled 时禁用输入并标记 data-disabled", () => {
    renderInput({ item: { disabled: true } });

    flush();

    expect(input().disabled).toBe(true);
    flush();
    expect(input()).toHaveAttribute("data-disabled");
    flush();
    expect(input()).not.toHaveAttribute("aria-keyshortcuts");
  });

  it("输入自身 disabled 时同样禁用", () => {
    renderInput({ input: { disabled: true } });

    flush();

    expect(input().disabled).toBe(true);
    flush();
    expect(input()).toHaveAttribute("data-disabled");
  });

  it("题目 invalid 时标记 aria-invalid 与 data-invalid", () => {
    renderInput({ item: { invalid: true } });

    flush();

    expect(input()).toHaveAttribute("aria-invalid", "true");
    flush();
    expect(input()).toHaveAttribute("data-invalid");
  });

  it("输入后变为已作答并回调 onChange", () => {
    const onChange = vi.fn();
    renderInput({ input: { onChange } });

    fireEvent.change(input(), { target: { value: "新的答案" } });

    flush();

    expect(onChange).toHaveBeenCalledTimes(1);
    flush();
    expect(input()).toHaveAttribute("data-filled");
    flush();
    expect(input()).toHaveAttribute("name", "q1");
  });

  it("清空输入后回到未作答", () => {
    renderInput({ input: { defaultValue: "初始" } });

    fireEvent.change(input(), { target: { value: "" } });

    flush();

    expect(input()).toHaveAttribute("data-empty");
    flush();
    expect(input()).not.toHaveAttribute("name");
  });

  it("受控输入被父级拒绝时恢复为受控值", () => {
    renderInput({ input: { value: "受控值", onChange: vi.fn() } });
    flush();

    fireEvent.change(input(), { target: { value: "被拒绝的值" } });
    flush();

    expect(input().value).toBe("受控值");
    expect(input()).toHaveAttribute("data-filled");
  });

  it("受控输入父级接受变更后显示新值", () => {
    const [value, setValue] = createSignal("初始");
    render(() => (
      <Questionnaire>
        <QuestionnaireItem name="q1">
          <QuestionnaireInput
            aria-label="自由作答"
            value={value()}
            onChange={(event) =>
              setValue((event.target as HTMLInputElement).value)
            }
          />
        </QuestionnaireItem>
      </Questionnaire>
    ));
    flush();

    fireEvent.change(input(), { target: { value: "更新后" } });
    flush();

    expect(value()).toBe("更新后");
    expect(input().value).toBe("更新后");
    expect(input()).toHaveAttribute("data-filled");
  });
});

describe("QuestionnaireInput - 重置", () => {
  it("非受控：reset 后回到 defaultValue 的作答状态", () => {
    renderInput({ input: { defaultValue: "初始" } });
    flush();
    expect(input()).toHaveAttribute("data-filled");

    fireEvent.change(input(), { target: { value: "" } });
    flush();
    expect(input()).toHaveAttribute("data-empty");

    fireEvent.reset(form());

    flush();

    expect(input()).toHaveAttribute("data-filled");
    flush();
    expect(input()).toHaveAttribute("name", "q1");
    expect(input().value).toBe("初始");
  });

  it("非受控且无 defaultValue：reset 清空已输入的值", () => {
    renderInput({});
    flush();

    fireEvent.change(input(), { target: { value: "临时输入" } });
    flush();
    expect(input()).toHaveAttribute("data-filled");

    fireEvent.reset(form());
    flush();

    expect(input().value).toBe("");
    expect(input()).toHaveAttribute("data-empty");
    expect(input()).not.toHaveAttribute("name");
  });

  it("受控：reset 不写内部填充状态，仍以外部值为准", () => {
    renderInput({ input: { value: "受控值" } });

    fireEvent.reset(form());

    flush();

    expect(input().value).toBe("受控值");
    flush();
    expect(input()).toHaveAttribute("data-filled");
  });
});

describe("QuestionnaireInput - 属性透传", () => {
  it("class 与 classList 都作用到 input 上", () => {
    renderInput({
      input: { class: ["custom-input", { "is-wide": true }] },
    });

    flush();

    expect(input().classList.contains("custom-input")).toBe(true);
    flush();
    expect(input().classList.contains("is-wide")).toBe(true);
  });

  it("脱离 QuestionnaireItem 渲染时抛出中文错误", () => {
    flush();
    expect(() => render(() => <QuestionnaireInput />)).toThrow(
      "必须渲染在 <QuestionnaireItem> 内部",
    );
  });
});

describe("QuestionnaireInput - 响应式默认值快照（回归）", () => {
  it("父级用 signal 传 defaultValue：初值生效，后续改 default 不覆盖本地编辑", () => {
    const [defaultValue, setDefaultValue] = createSignal("初始答案");
    render(() => (
      <Questionnaire>
        <QuestionnaireItem name="q1">
          <QuestionnaireInput
            aria-label="自由作答"
            defaultValue={defaultValue()}
          />
        </QuestionnaireItem>
      </Questionnaire>
    ));
    flush();

    expect(input().value).toBe("初始答案");
    expect(input()).toHaveAttribute("data-filled");
    expect(input()).toHaveAttribute("name", "q1");

    fireEvent.change(input(), { target: { value: "本地编辑" } });
    flush();
    expect(input().value).toBe("本地编辑");

    setDefaultValue("新的默认值");
    flush();
    flush();

    expect(input().value).toBe("本地编辑");
    expect(input()).toHaveAttribute("data-filled");
    expect(input()).toHaveAttribute("name", "q1");
    expect(input().defaultValue).toBe("初始答案");
  });
});
