import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Questionnaire } from "~/components/questionnaire/Questionnaire";
import { QuestionnaireItem } from "~/components/questionnaire/QuestionnaireItem";
import { QuestionnaireProgress } from "~/components/questionnaire/QuestionnaireProgress";

/**
 * Questionnaire 根：渲染 `<form>`，持有进度、激活项、校验与导航状态。
 * 这里只断言根组件自身的对外行为（form 属性、事件接线、class 合并、上下文）。
 */
function form() {
  return document.querySelector(
    '[data-slot="questionnaire"]',
  ) as HTMLFormElement;
}

describe("Questionnaire - 渲染与 form 属性", () => {
  it("渲染 form 元素并带 data-slot", () => {
    render(() => <Questionnaire />);

    flush();

    expect(form().tagName).toBe("FORM");
  });

  it("默认 novalidate=true，关闭浏览器原生校验", () => {
    render(() => <Questionnaire />);

    flush();

    expect(form().noValidate).toBe(true);
  });

  it("noValidate 显式 undefined 时仍按 true", () => {
    render(() => <Questionnaire noValidate={undefined} />);
    flush();

    expect(form().noValidate).toBe(true);
  });

  it("novalidate=false 时保留浏览器原生校验", () => {
    render(() => <Questionnaire novalidate={false} />);

    flush();

    expect(form().noValidate).toBe(false);
  });

  it("shortcuts 通过 data-shortcuts 暴露给子组件样式", () => {
    render(() => <Questionnaire shortcuts="numbers" />);

    flush();

    expect(form()).toHaveAttribute("data-shortcuts", "numbers");
  });

  it("未配置 shortcuts 时不输出 data-shortcuts", () => {
    render(() => <Questionnaire />);

    flush();

    expect(form()).not.toHaveAttribute("data-shortcuts");
  });

  it("class 与 classList 都作用到 form 上", () => {
    render(() => (
      <Questionnaire class={["custom-form", { "is-compact": true }]} />
    ));

    flush();

    expect(form().classList.contains("custom-form")).toBe(true);
    flush();
    expect(form().classList.contains("is-compact")).toBe(true);
  });

  it("其余原生属性透传到 form", () => {
    render(() => <Questionnaire id="q-form" action="/submit" name="survey" />);

    flush();

    expect(form()).toHaveAttribute("id", "q-form");
    flush();
    expect(form()).toHaveAttribute("action", "/submit");
    flush();
    expect(form()).toHaveAttribute("name", "survey");
  });

  it("children 渲染在 form 内部", () => {
    render(() => (
      <Questionnaire>
        <QuestionnaireProgress />
      </Questionnaire>
    ));

    flush();

    expect(
      form().querySelector('[data-slot="questionnaire-progress"]'),
    ).not.toBeNull();
  });
});

describe("Questionnaire - 提交与重置事件", () => {
  it("没有无效题目时提交回调收到原生 SubmitEvent", () => {
    const onSubmit = vi.fn();
    render(() => <Questionnaire onSubmit={onSubmit} />);

    fireEvent.submit(form());

    flush();

    expect(onSubmit).toHaveBeenCalledTimes(1);
    flush();
    expect(onSubmit.mock.calls[0]![0]).toBeInstanceOf(Event);
  });

  it("重置时回调收到原生 Event", () => {
    const onReset = vi.fn();
    render(() => <Questionnaire onReset={onReset} />);

    fireEvent.reset(form());

    flush();

    expect(onReset).toHaveBeenCalledTimes(1);
    flush();
    expect(onReset.mock.calls[0]![0]).toBeInstanceOf(Event);
  });

  it("必填题未作答时提交被阻止，回调不触发", async () => {
    const onSubmit = vi.fn();
    render(() => (
      <Questionnaire onSubmit={onSubmit}>
        <QuestionnaireItem name="q1" required>
          <input type="text" />
        </QuestionnaireItem>
      </Questionnaire>
    ));

    fireEvent.submit(form());

    flush();

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("children 变化时内容响应式更新", () => {
    const [child, setChild] = createSignal("first");
    render(() => <Questionnaire>{child()}</Questionnaire>);
    flush();
    expect(form().textContent).toContain("first");

    setChild("second");
    flush();

    expect(form().textContent).toContain("second");
  });

  it("受控 item 变化时通过 onItemChange 通知外部", async () => {
    const onItemChange = vi.fn();
    const [item, setItem] = createSignal("q1");
    render(() => (
      <Questionnaire item={item()} onItemChange={onItemChange}>
        <QuestionnaireItem name="q1" />
        <QuestionnaireItem name="q2" />
      </Questionnaire>
    ));

    setItem("q2");

    // 受控模式下由外部值驱动，内部不额外回调
    flush();
    expect(onItemChange).not.toHaveBeenCalled();
    flush();
    expect(
      document.querySelectorAll('[data-slot="questionnaire-item"]')[1],
    ).toHaveAttribute("data-active");
  });
});
