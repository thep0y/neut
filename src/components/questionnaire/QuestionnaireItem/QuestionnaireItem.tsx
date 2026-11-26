import { createTrackedEffect, onCleanup, omit } from "solid-js";
import { StableChildren, clsx, createRefEffect, mergeDefaults } from "~/utils";
import { QuestionnaireItemContext } from "../questionnaire.context";
import { useQuestionnaireItem } from "../useQuestionnaireItem";
import type { QuestionnaireItemStatus } from "../questionnaire.types";
import type { QuestionnaireItemProps } from "../questionnaire.types";

/** 单个题目:fieldset,非激活时 hidden + inert,并向 Root 注册命令式句柄 */
export function QuestionnaireItem(props: QuestionnaireItemProps) {
  const merged = mergeDefaults(
    { required: false, multiple: false, disabled: false, invalid: false },
    props,
  );
  const rest = omit(
    merged,
    "name",
    "required",
    "multiple",
    "disabled",
    "invalid",
    "onStatusChange",
    "class",
    "children",
  );
  const engine = useQuestionnaireItem({
    name: merged.name,
    required: () => merged.required,
    multiple: () => merged.multiple,
    disabled: () => merged.disabled,
    invalid: () => merged.invalid,
  });

  let lastStatus: QuestionnaireItemStatus | undefined;
  createTrackedEffect(() => {
    const status = engine.context.status();
    if (lastStatus !== undefined && lastStatus !== status) {
      merged.onStatusChange?.(status);
    }
    lastStatus = status;
  });

  return (
    <QuestionnaireItemContext value={engine.context}>
      <fieldset
        {...rest}
        ref={createRefEffect((el) => {
          return engine.registerElement(el);
        })}
        disabled={engine.context.disabled()}
        hidden={!engine.context.active()}
        inert={!engine.context.active()}
        tabindex={-1}
        aria-describedby={engine.describedBy()}
        aria-invalid={engine.context.invalid() ? "true" : undefined}
        aria-keyshortcuts={engine.keyshortcuts()}
        data-slot="questionnaire-item"
        data-active={engine.context.active() ? "" : undefined}
        data-status={engine.context.status()}
        data-invalid={engine.context.invalid() ? "" : undefined}
        data-disabled={engine.context.disabled() ? "" : undefined}
        class={[
          clsx(
            "flex min-w-0 flex-col gap-4 border-0 p-0 outline-none",
            merged.class,
          ),
        ]}
      >
        <StableChildren>{merged.children}</StableChildren>
      </fieldset>
    </QuestionnaireItemContext>
  );
}
