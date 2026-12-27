import {
  createEffect,
  createSignal,
  createUniqueId,
  onSettled,
  untrack,
  type Accessor,
} from "solid-js";
import { useQuestionnaireItemContext } from "../questionnaire.context";

import {
  createQuestionnaireChangeDetails,
  keyShortcutText,
} from "../questionnaire.utils";
import {
  decideChoiceSelectionChange,
  isChoiceRequired,
  resolveChoiceChecked,
  resolveChoiceName,
  resolveChoiceShortcut,
} from "./questionnaire-choice.utils";

interface Options {
  value: string;
  checked?: Accessor<boolean | undefined>;
  defaultChecked?: Accessor<boolean>;
  disabled?: Accessor<boolean>;
  onChange?: (
    event: Event,
    details: { cancel: () => void; readonly isCanceled: boolean },
  ) => void;
}

/**
 * 固定选项的状态:选中由 Item 的选中集合驱动(受控时用 checked),
 * 同时把 input 注册成 Item 的 answer control,以便校验与快捷键。
 */
export function useQuestionnaireChoice(options: Options) {
  const item = useQuestionnaireItemContext("QuestionnaireChoice");
  const id = createUniqueId();
  const [input, setInput] = createSignal<HTMLInputElement>();

  const isDisabled = () => item.disabled() || !!options.disabled?.();
  const type = () => (item.multiple() ? "checkbox" : "radio");
  const shortcut = () =>
    resolveChoiceShortcut({
      byChoiceValue: item.shortcutByChoiceValue(),
      byAnswerId: item.shortcutByAnswerId(),
      value: options.value,
      id,
    });

  const required = () =>
    isChoiceRequired({
      required: item.required(),
      multiple: item.multiple(),
      hasInputAnswer: item.hasInputAnswer(),
    });

  const name = () => resolveChoiceName(item.status(), item.name);

  // defaultChecked 同时驱动"选中集合"与"默认值"两处注册，合并成一个
  // effect：同一个 accessor 只订阅一次，长问卷不再产生 2N 个 relay。
  createEffect(
    () => !!options.defaultChecked?.(),
    (selected) => {
      item.registerAnswerSelection(id, selected);
      item.setAnswerDefault(id, selected);
    },
  );

  createEffect(
    () => ({ element: input(), type: type() }),
    (state) => {
      if (!state.element) return;
      return item.registerAnswerControl({
        id,
        element: state.element,
        type: "choice",
        value: options.value,
        // 禁用态由 status memo 直接读取值器；这里的快照只给命令式路径
        // （焦点/原生校验）兜底，读当前值用 untrack 声明"不进依赖图"。
        disabled: untrack(() => isDisabled()),
        ownDisabled: untrack(() => !!options.disabled?.()),
      });
    },
  );

  // 受控 disabled 变化时不再回写 answers（否则 runtime 变化会先按旧
  // answers 渲染一帧再补写，触发 EFFECT_RELAY_TEAR）。
  onSettled(() => item.registerAnswerDisabled(id, isDisabled));

  const checkedResolved = () =>
    resolveChoiceChecked({
      controlled: options.checked?.(),
      status: item.status(),
      selectedAnswerIds: item.selectedAnswerIds(),
      id,
    });

  // 受控选中态由 Item 的 selections memo 直接读取本 createAccessor 派生：
  // 不再用 effect 把 checked 回写成选中集合（否则 runtime/checked 变化时，
  // 子组件会先按新 checked + 旧 selections 渲染一帧，触发 EFFECT_RELAY_TEAR）。
  onSettled(() => item.registerControlledAnswer(id, () => options.checked?.()));

  createEffect(
    () => ({ element: input(), checked: checkedResolved() }),
    (state) => {
      if (state.element) state.element.checked = state.checked;
    },
  );

  const handleChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const details = createQuestionnaireChangeDetails();
    options.onChange?.(event, details);
    const controlled = options.checked?.();
    const next = decideChoiceSelectionChange({
      canceled: event.defaultPrevented || details.isCanceled,
      controlled,
      status: item.status(),
      checked: target.checked,
    });
    if (next !== null) item.setAnswerSelectionFromInteraction(id, next);
    // 原生控件在 change 前已翻转 checked；受控方若拒绝/规范化变更，
    // 必须把 DOM 拉回受控值，否则视觉状态与 FormData 都会偏离受控状态。
    if (controlled !== undefined) {
      const expected = checkedResolved();
      if (target.checked !== expected) target.checked = expected;
    }
  };

  /** aria-keyshortcuts：只有"可用且当前勾选"时才附上 Enter 提示 */
  const ariaKeyShortcuts = () =>
    keyShortcutText(shortcut(), !isDisabled() && checkedResolved());

  return {
    id,
    setInput,
    type,
    isDisabled,
    shortcut,
    checkedResolved,
    handleChange,
    invalid: item.invalid,
    required,
    name,
    ariaKeyShortcuts,
    inputProps: () => ({
      "aria-keyshortcuts": ariaKeyShortcuts(),
      "aria-invalid": item.invalid() || undefined,
      checked: checkedResolved(),
      disabled: isDisabled(),
      id,
      name: name(),
      onChange: handleChange,
      required: required(),
      type: type(),
      value: options.value,
    }),
  };
}
