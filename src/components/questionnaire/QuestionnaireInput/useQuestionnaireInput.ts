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
  hasText,
  keyShortcutText,
} from "../questionnaire.utils";

interface Options {
  type: Accessor<string>;
  defaultValue: Accessor<string | undefined>;
  value: Accessor<string | undefined>;
  disabled: Accessor<boolean | undefined>;
  onChange?: (
    event: Event,
    details: { cancel: () => void; readonly isCanceled: boolean },
  ) => void;
}

/**
 * 自由作答输入:作为 Item 的一个 answer control 参与校验与 FormData。
 * 选中时才有 name(参与提交),否则用 form="" 排除在表单之外。
 */
export function useQuestionnaireInput(options: Options) {
  const item = useQuestionnaireItemContext("QuestionnaireInput");
  const id = createUniqueId();
  const [input, setInput] = createSignal<HTMLInputElement>();
  // 默认填充值只读一次作为初始种子：untrack 声明一次性快照，允许本地编辑覆盖，
  // 父级后续改 default 不覆盖本地编辑结果（accessor 避免组件 body 直接读 props）。
  const initialDefaultValue = untrack(() => options.defaultValue());
  const [internalFilled, setInternalFilled] = createSignal(
    hasText(initialDefaultValue),
  );
  const [resetSeen, setResetSeen] = createSignal(0);

  const controlled = () => options.value() !== undefined;
  const isDisabled = () => item.disabled() || !!options.disabled?.();
  const selected = () => item.selectedAnswerIds().includes(id);
  const filled = () =>
    controlled() ? hasText(options.value()) : internalFilled();

  // 初始选中与默认值都是"挂载时登记一次、卸载时注销"的生命周期工作：
  // 用 onSettled 的 setup + 返回清理函数表达（registerAnswerSelection 返回注销函数）。
  onSettled(() => item.registerAnswerSelection(id, internalFilled()));
  onSettled(() => item.setAnswerDefault(id, internalFilled()));

  createEffect(
    () => input(),
    (element) => {
      if (!element) return;
      return item.registerAnswerControl({
        id,
        element,
        type: "input",
        // 同 Choice：禁用态由 status memo 读取值器，这里只存命令式兜底快照
        disabled: untrack(isDisabled),
      });
    },
  );

  // 受控 disabled 变化不再回写 answers，避免 EFFECT_RELAY_TEAR
  onSettled(() => item.registerAnswerDisabled(id, isDisabled));

  createEffect(
    () => ({
      version: item.resetVersion(),
      seen: resetSeen(),
      controlled: controlled(),
      element: input(),
      value: options.value(),
    }),
    (state) => {
      if (state.version === state.seen) return;
      setResetSeen(state.version);
      if (!state.controlled) {
        setInternalFilled(hasText(initialDefaultValue));
        // 清空后的输入框已被 form="" 排除在表单外，浏览器原生 reset 不会
        // 重置它，必须手动把 DOM 值拉回 defaultValue 才能与内部状态一致。
        if (state.element) state.element.value = initialDefaultValue ?? "";
        return;
      }
      // 受控值在 reset 后通常没变，JSX 不会重新赋值；显式把 DOM 拉回
      // 受控值，避免「输入框显示旧文字、FormData 却为空」。
      if (state.element) state.element.value = state.value!;
    },
  );

  // 受控填充态同样改为登记取值器，由 Item 的 selections memo 在同一次
  // flush 内派生（effect 回写会让读取该题状态的子组件多渲染一帧）。
  const controlledChecked = () =>
    controlled() ? hasText(options.value()) : undefined;
  onSettled(() => item.registerControlledAnswer(id, controlledChecked));

  const handleChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const details = createQuestionnaireChangeDetails();
    options.onChange?.(event, details);
    if (!event.defaultPrevented && !details.isCanceled) {
      const nextFilled = hasText(target.value);
      if (!controlled()) setInternalFilled(nextFilled);
      item.setAnswerSelectionFromInteraction(id, nextFilled);
    }
    // 受控输入若父级不接受本次变更，原生 DOM 不会因值未变而自动回写，
    // 需要显式恢复为受控值，避免页面显示和 FormData 提交被拒绝的内容。
    if (controlled()) {
      const controlledValue = options.value() as string;
      if (target.value !== controlledValue) target.value = controlledValue;
    }
  };

  return {
    id,
    setInput,
    selected,
    filled,
    isDisabled,
    invalid: item.invalid,
    controlled,
    defaultValue: () => initialDefaultValue,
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
      defaultValue: controlled() ? undefined : initialDefaultValue,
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
