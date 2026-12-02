import { describe, expect, it } from "vitest";
import {
  decideChoiceSelectionChange,
  isChoiceRequired,
  resolveChoiceChecked,
  resolveChoiceName,
  resolveChoiceShortcut,
} from "~/components/questionnaire/QuestionnaireChoice/questionnaire-choice.utils";
import { flush } from "solid-js";

describe("resolveChoiceChecked", () => {
  it("受控且未跳过时以受控值为准", () => {
    flush();
    expect(
      resolveChoiceChecked({
        controlled: true,
        status: "answered",
        selectedAnswerIds: [],
        id: "a",
      }),
    ).toBe(true);
  });

  it("受控但已跳过时一律不勾选", () => {
    flush();
    expect(
      resolveChoiceChecked({
        controlled: true,
        status: "skipped",
        selectedAnswerIds: ["a"],
        id: "a",
      }),
    ).toBe(false);
  });

  it("非受控时看选中集合", () => {
    flush();
    expect(
      resolveChoiceChecked({
        controlled: undefined,
        status: "answered",
        selectedAnswerIds: ["a", "b"],
        id: "a",
      }),
    ).toBe(true);
    flush();
    expect(
      resolveChoiceChecked({
        controlled: undefined,
        status: "answered",
        selectedAnswerIds: ["b"],
        id: "a",
      }),
    ).toBe(false);
  });
});

describe("isChoiceRequired", () => {
  it("必填、单选、没有文本框作答时才需要原生 required", () => {
    flush();
    expect(
      isChoiceRequired({
        required: true,
        multiple: false,
        hasInputAnswer: false,
      }),
    ).toBe(true);
  });

  it.each([
    ["整题非必填", { required: false, multiple: false, hasInputAnswer: false }],
    ["多选", { required: true, multiple: true, hasInputAnswer: false }],
    [
      "本题有文本框作答",
      { required: true, multiple: false, hasInputAnswer: true },
    ],
  ])("%s 时不需要", (_name, options) => {
    flush();
    expect(isChoiceRequired(options)).toBe(false);
  });
});

describe("resolveChoiceName", () => {
  it("未跳过时使用题目名", () => {
    flush();
    expect(resolveChoiceName("answered", "q1")).toBe("q1");
  });

  it("已跳过时不提交字段名", () => {
    flush();
    expect(resolveChoiceName("skipped", "q1")).toBeUndefined();
  });
});

describe("decideChoiceSelectionChange", () => {
  it("用户回调已取消时不写回", () => {
    flush();
    expect(
      decideChoiceSelectionChange({
        canceled: true,
        controlled: undefined,
        status: "answered",
        checked: true,
      }),
    ).toBeNull();
  });

  it("非受控时采用原生勾选结果", () => {
    flush();
    expect(
      decideChoiceSelectionChange({
        canceled: false,
        controlled: undefined,
        status: "answered",
        checked: true,
      }),
    ).toBe(true);
    flush();
    expect(
      decideChoiceSelectionChange({
        canceled: false,
        controlled: undefined,
        status: "answered",
        checked: false,
      }),
    ).toBe(false);
  });

  it("受控且已跳过、原生结果与受控值相同时补一次写回", () => {
    flush();
    expect(
      decideChoiceSelectionChange({
        canceled: false,
        controlled: true,
        status: "skipped",
        checked: true,
      }),
    ).toBe(true);
  });

  it("受控且已跳过、但原生结果与受控值不同时不写回", () => {
    flush();
    expect(
      decideChoiceSelectionChange({
        canceled: false,
        controlled: true,
        status: "skipped",
        checked: false,
      }),
    ).toBeNull();
  });

  it("受控且未跳过时交给受控方，自己不写", () => {
    flush();
    expect(
      decideChoiceSelectionChange({
        canceled: false,
        controlled: false,
        status: "answered",
        checked: true,
      }),
    ).toBeNull();
  });
});

describe("resolveChoiceShortcut", () => {
  it("声明式 value 映射优先", () => {
    flush();
    expect(
      resolveChoiceShortcut({
        byChoiceValue: new Map([["one", "A"]]),
        byAnswerId: new Map([["id-1", "B"]]),
        value: "one",
        id: "id-1",
      }),
    ).toBe("A");
  });

  it("没有声明式映射时按答案 id 分配", () => {
    flush();
    expect(
      resolveChoiceShortcut({
        byChoiceValue: null,
        byAnswerId: new Map([["id-1", "B"]]),
        value: "one",
        id: "id-1",
      }),
    ).toBe("B");
  });

  it("声明式映射里没有该 value 时回退到 id 映射", () => {
    flush();
    expect(
      resolveChoiceShortcut({
        byChoiceValue: new Map([["other", "A"]]),
        byAnswerId: new Map([["id-1", "C"]]),
        value: "one",
        id: "id-1",
      }),
    ).toBe("C");
  });

  it("两套映射都没有时返回 null", () => {
    flush();
    expect(
      resolveChoiceShortcut({
        byChoiceValue: null,
        byAnswerId: new Map(),
        value: "one",
        id: "id-1",
      }),
    ).toBeNull();
  });
});
