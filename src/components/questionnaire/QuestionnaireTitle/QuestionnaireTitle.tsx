import { omit, createMemo } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { clsx } from "~/utils";
import type { QuestionnaireTitleProps } from "../questionnaire.types";

/** 题目标题(legend);可用 component 换成 CardTitle / DialogTitle 等 */
export function QuestionnaireTitle<T extends ValidComponent = "legend">(
  props: QuestionnaireTitleProps<T>,
) {
  const rest = createMemo(() => ({ ...omit(props, "class", "component") }));
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? "legend",
  );
  return (
    <Component
      {...rest()}
      data-slot="questionnaire-title"
      class={[
        clsx(
          "text-base leading-snug font-medium text-pretty [&:not(:has(~[data-slot=questionnaire-description]))]:mb-4",
          props.class,
        ),
      ]}
    />
  );
}
