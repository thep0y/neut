import {
  createUniqueId,
  onCleanup,
  onSettled,
  omit,
  createMemo,
} from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { clsx } from "~/utils";
import { useQuestionnaireItemContext } from "../questionnaire.context";
import type { QuestionnaireDescriptionProps } from "../questionnaire.types";

/** 题目描述(p);id 注册给 Item,用于 fieldset 的 aria-describedby */
export function QuestionnaireDescription<T extends ValidComponent = "p">(
  props: QuestionnaireDescriptionProps<T>,
) {
  const item = useQuestionnaireItemContext("QuestionnaireDescription");
  const rest = createMemo(() => ({
    ...omit(props, "id", "class", "component"),
  }));
  const id = props.id ?? createUniqueId();
  onSettled(() => item.registerDescription(id));
  const Component = dynamic(() => (props.component as ValidComponent) ?? "p");

  return (
    <Component
      {...rest()}
      id={id}
      data-slot="questionnaire-description"
      class={[clsx("text-sm text-muted-foreground text-pretty", props.class)]}
    />
  );
}
