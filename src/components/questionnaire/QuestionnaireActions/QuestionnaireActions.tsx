import { omit } from "solid-js";
import { cn } from "~/utils";
import type { QuestionnaireChoicesProps } from "../questionnaire.types";

/** 底部操作区:Previous 左对齐,Skip/Next/Submit 右对齐 */
export function QuestionnaireActions(props: QuestionnaireChoicesProps) {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...rest}
      data-slot="questionnaire-actions"
      class={[
        cn(
          "grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 sm:min-h-8",
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
}
