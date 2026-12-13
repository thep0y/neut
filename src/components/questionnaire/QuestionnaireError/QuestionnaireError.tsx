import { createUniqueId, onSettled, omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { cn } from "~/utils";
import { useQuestionnaireItemContext } from "../questionnaire.context";
import type { QuestionnaireErrorProps } from "../questionnaire.types";

/** 校验错误提示(p);invalid 时显示并挂 role="alert",id 注册给 Item */
export function QuestionnaireError<T extends ValidComponent = "p">(
  props: QuestionnaireErrorProps<T>,
) {
  const item = useQuestionnaireItemContext("QuestionnaireError");
  const rest = omit(
    props,
    "id",
    "class",
    "component",
    "children",
    "requiredMessage",
    "optionalMessage",
  );
  const id = props.id ?? createUniqueId();
  item.registerErrorAtRender?.(id);
  onSettled(() => item.registerError(id));
  const Component = dynamic(() => (props.component as ValidComponent) ?? "p");

  return (
    <Component
      {...rest}
      id={id}
      role={item.invalid() ? "alert" : undefined}
      hidden={!item.invalid()}
      data-slot="questionnaire-error"
      data-invalid={item.invalid() ? "" : undefined}
      class={[cn("mt-2 text-sm text-destructive", props.class)]}
    >
      {props.children ??
        (item.required()
          ? (props.requiredMessage ?? "Choose an answer to continue.")
          : (props.optionalMessage ??
            "Choose an answer or skip this question."))}
    </Component>
  );
}
