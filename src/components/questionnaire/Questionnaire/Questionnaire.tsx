import { createSignal, onCleanup, omit } from "solid-js";
import { StableChildren, clsx, createRefEffect, mergeDefaults } from "~/utils";
import { QuestionnaireRootContext } from "../questionnaire.context";
import { useQuestionnaireRoot } from "../useQuestionnaireRoot";
import type { QuestionnaireProps } from "../questionnaire.types";

/** Questionnaire 根:渲染 form,持有进度、激活项、校验与导航状态 */
export function Questionnaire(props: QuestionnaireProps) {
  const merged = mergeDefaults({ noValidate: true }, props);
  const rest = omit(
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
  );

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
      <StableChildren>
        <form
          {...rest}
          ref={createRefEffect((el) => {
            setForm(el);

            return () => setForm(undefined);
          })}
          novalidate={merged.noValidate}
          data-slot="questionnaire"
          data-shortcuts={formProps["data-shortcuts"]}
          onKeyDown={formProps.onKeyDown}
          onSubmit={formProps.onSubmit}
          onReset={formProps.onReset}
          class={[clsx("flex w-full min-w-0 flex-col gap-4", merged.class)]}
        >
          {merged.children}
        </form>
      </StableChildren>
    </QuestionnaireRootContext>
  );
}
