import {
  createEffect,
  createSignal,
  createUniqueId,
  onSettled,
  type Accessor,
} from "solid-js";
import { useQuestionnaireItemContext } from "../questionnaire.context";
import { hasText, keyShortcutText } from "../questionnaire.utils";

interface Options {
  type: Accessor<string>;
  defaultValue: Accessor<string | undefined>;
  value: Accessor<string | undefined>;
  disabled: Accessor<boolean | undefined>;
  onChange?: (event: Event) => void;
}

/**
 * 自由作答输入:作为 Item 的一个 answer control 参与校验与 FormData。
 * 选中时才有 name(参与提交),否则用 form="" 排除在表单之外。
 */
export function useQuestionnaireInput(options: Options) {
  const item = useQuestionnaireItemContext("QuestionnaireInput");
  const id = createUniqueId();
  const [input, setInput] = createSignal<HTMLInputElement>();
  const initialFilled = hasText(options.defaultValue());
  const [internalFilled, setInternalFilled] = createSignal(initialFilled);
  const [resetSeen, setResetSeen] = createSignal(0);

  const controlled = () => options.value() !== undefined;
  const isDisabled = () => item.disabled() || !!options.disabled?.();
  const selected = () => item.selectedAnswerIds().includes(id);
  const filled = () =>
    controlled() ? hasText(options.value()) : internalFilled();

  // 初始选中与默认值都是"挂载时登记一次、卸载时注销"的生命周期工作：
  // 用 onSettled 的 setup + 返回清理函数表达（registerAnswerSelection 返回注销函数）。
  onSettled(() => item.registerAnswerSelection(id, initialFilled));
  onSettled(() => item.setAnswerDefault(id, initialFilled));

  createEffect(
    () => ({ element: input(), disabled: isDisabled() }),
    ({ element, disabled }) => {
      if (!element) return;
      return item.registerAnswerControl({
        id,
        element,
        type: "input",
        disabled,
      });
    },
  );

  createEffect(
    () => ({
      version: item.resetVersion(),
      seen: resetSeen(),
      controlled: controlled(),
    }),
    (state) => {
      if (state.version === state.seen) return;
      setResetSeen(state.version);
      if (!state.controlled) setInternalFilled(initialFilled);
    },
  );

  // 受控同步：value 变化时把 hasText(value) 写回 Item 的选中集合。
  // 非受控：value 恒为 undefined（受控/非受控由同一个 accessor 判定），
  // 因此这里没有"按 value 写 defaultValue"的分支——之前那句
  // `else if (value !== undefined)` 永远不成立，已删除。
  createEffect(
    () => ({
      element: input(),
      value: options.value(),
      controlled: controlled(),
    }),
    (state) => {
      if (!state.element || !state.controlled) return;
      item.syncControlledAnswerSelection(id, hasText(state.value));
    },
  );

  const handleChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    options.onChange?.(event);
    if (event.defaultPrevented) return;
    const nextFilled = hasText(target.value);
    if (!controlled()) setInternalFilled(nextFilled);
    item.setAnswerSelectionFromInteraction(id, nextFilled);
  };

  return {
    id,
    setInput,
    selected,
    filled,
    isDisabled,
    invalid: item.invalid,
    controlled,
    name: () => (selected() ? item.name : undefined),
    formValue: () => (selected() ? undefined : ""),
    ariaKeyShortcuts: () =>
      keyShortcutText(null, !isDisabled() && filled() && selected()),
    inputProps: () => ({
      "aria-invalid": item.invalid() || undefined,
      "aria-keyshortcuts": keyShortcutText(
        null,
        !isDisabled() && filled() && selected(),
      ),
      defaultValue: controlled() ? undefined : options.defaultValue(),
      disabled: isDisabled(),
      form: selected() ? undefined : "",
      id,
      name: selected() ? item.name : undefined,
      onChange: handleChange,
      type: options.type(),
      value: controlled() ? options.value() : undefined,
    }),
  };
}
