import {
  children,
  createSignal,
  type Setter,
  omit,
  untrack,
  createMemo,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { clsx, createRefEffect, mergeDefaults } from "~/utils";
import { QuestionnaireRootContext } from "../questionnaire.context";
import { useQuestionnaireRoot } from "../useQuestionnaireRoot";
import type { QuestionnaireProps } from "../questionnaire.types";

interface QuestionnaireFormProps {
  merged: any;
  rest: Record<string, unknown>;
  formProps: any;
  setForm: Setter<HTMLFormElement | undefined>;
  children: JSX.Element;
}

/**
 * Provider 内部的 form shell。
 *
 * Solid 2 的 children 是 accessor；这里在 Provider 自己的 owner 下解析一次，
 * 避免父级状态更新时子组件因 owner 变化被重新创建，同时保证 Item 能读到
 * QuestionnaireRootContext。
 */
function QuestionnaireForm(props: QuestionnaireFormProps) {
  const resolved = children(() => untrack(() => props.children));

  return (
    <form
      {...props.rest}
      ref={createRefEffect((el) => {
        props.setForm(el);

        return () => props.setForm(undefined);
      })}
      novalidate={props.merged.noValidate}
      data-slot="questionnaire"
      data-shortcuts={props.formProps["data-shortcuts"]}
      onKeyDown={props.formProps.onKeyDown}
      onSubmit={props.formProps.onSubmit}
      onReset={props.formProps.onReset}
      class={[clsx("flex w-full min-w-0 flex-col gap-4", props.merged.class)]}
    >
      {resolved()}
    </form>
  );
}

/** Questionnaire 根:渲染 form,持有进度、激活项、校验与导航状态 */
export function Questionnaire(props: QuestionnaireProps) {
  const merged = mergeDefaults({ noValidate: true }, props);
  const rest = createMemo(() => ({
    ...omit(
      merged,
      "class",
      "children",
      "defaultItem",
      "item",
      "items",
      "onItemChange",
      "shortcuts",
      "noValidate",
      "onReset",
      "onSubmit",
    ),
  }));

  const [form, setForm] = createSignal<HTMLFormElement>();
  const { context, formProps } = useQuestionnaireRoot({
    item: () => merged.item,
    defaultItem: () => merged.defaultItem,
    items: () => merged.items,
    shortcuts: () => merged.shortcuts,
    noValidate: () => merged.noValidate,
    onItemChange: (item) => merged.onItemChange?.(item),
    onReset: (event) => merged.onReset?.(event),
    onSubmit: (event) => merged.onSubmit?.(event),
    formRef: form,
  });

  return (
    <QuestionnaireRootContext value={context}>
      <QuestionnaireForm
        merged={merged}
        rest={rest()}
        formProps={formProps}
        setForm={setForm}
      >
        {merged.children}
      </QuestionnaireForm>
    </QuestionnaireRootContext>
  );
}
