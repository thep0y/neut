import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { useQuestionnaireInput } from "./useQuestionnaireInput";
import type { QuestionnaireInputProps } from "../questionnaire.types";

const inputClasses =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none transition-[color,box-shadow,background-color] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 md:text-sm dark:bg-input/30";

/** 自由作答输入(需有可见 label、aria-label 或 aria-labelledby 提供可访问名称) */
export function QuestionnaireInput(props: QuestionnaireInputProps) {
  const rest = createMemo(() => ({
    ...omit(
      props,
      "type",
      "defaultValue",
      "value",
      "disabled",
      "onChange",
      "class",
    ),
  }));

  const engine = useQuestionnaireInput({
    type: () => props.type ?? "text",
    defaultValue: () => props.defaultValue,
    value: () => props.value,
    disabled: () => props.disabled,
    onChange: (event) => props.onChange?.(event),
  });

  return (
    <div
      data-slot="questionnaire-input-wrapper"
      class="group/questionnaire-input relative min-w-0"
    >
      <input
        {...rest()}
        ref={(el) => {
          engine.setInput(el);
          // 非受控时把 defaultValue 写入 DOM(Solid 的 input 没有 defaultValue 绑定)
          if (!engine.controlled() && props.defaultValue !== undefined) {
            el.defaultValue = props.defaultValue;
            // Solid 2 挂载时可能已写过 value=""，defaultValue 不会再回填 value。
            if (el.value === "") el.value = props.defaultValue;
          }
        }}
        id={engine.id}
        type={props.type ?? "text"}
        name={engine.name()}
        form={engine.formValue()}
        {...(engine.controlled() ? { value: props.value } : {})}
        defaultValue={engine.controlled() ? undefined : props.defaultValue}
        disabled={engine.isDisabled()}
        aria-invalid={engine.invalid() ? "true" : undefined}
        aria-keyshortcuts={engine.ariaKeyShortcuts()}
        onChange={(value: string | Event) => {
          // Input 对文本 onChange 回调的是字符串，而 answer engine 需要原生
          // 事件形状（target.value / defaultPrevented）。
          const event =
            typeof value === "string"
              ? ({
                  target: { value },
                  defaultPrevented: false,
                  preventDefault() {},
                } as unknown as Event)
              : value;
          engine.inputProps().onChange(event);
        }}
        data-slot="questionnaire-input"
        data-filled={engine.filled() ? "" : undefined}
        data-empty={engine.filled() ? undefined : ""}
        data-disabled={engine.isDisabled() ? "" : undefined}
        data-invalid={engine.invalid() ? "" : undefined}
        class={[clsx(inputClasses, props.class)]}
      />
    </div>
  );
}
