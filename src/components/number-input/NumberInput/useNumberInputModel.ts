import { createMemo, createSignal, untrack, type Accessor } from "solid-js";
import {
  clamp,
  defaultFormatNumber,
  defaultParseNumber,
  roundToStep,
} from "./NumberInput.utils";
import { createNumberInputChangeEventDetails } from "./create-change-event-details";
import type {
  NumberInputChangeReason,
  NumberInputProps,
} from "./NumberInput.types";

export interface NumberInputModel {
  step: Accessor<number>;
  largeStep: Accessor<number>;
  value: Accessor<number | null>;
  text: Accessor<string>;
  focused: Accessor<boolean>;
  setFocused: (focused: boolean) => void;
  draft: Accessor<string | undefined>;
  setDraft: (draft: string | undefined) => void;
  rejected: Accessor<{ value: number | null } | null>;
  setRejected: (rejected: { value: number | null } | null) => void;
  isControlled: Accessor<boolean>;
  format: (value: number | null) => string;
  parse: (text: string) => number | null;
  commit: (
    next: number | null,
    reason: NumberInputChangeReason,
    event?: Event,
  ) => boolean;
  commitClamped: (
    next: number,
    reason: NumberInputChangeReason,
    event?: Event,
  ) => boolean;
  reset: () => void;
  stepBy: (
    delta: number,
    reason: NumberInputChangeReason,
    event?: Event,
  ) => void;
  canDecrement: Accessor<boolean>;
  canIncrement: Accessor<boolean>;
}

/**
 * NumberInput 的受控/非受控状态与提交模型。
 *
 * 文本完全由 value/draft/rejected 派生，不用 effect 回写，避免 value 与 text
 * 分处两个 flush 时下游先看到新 value + 旧 text（EFFECT_RELAY_TEAR）。
 */
export function useNumberInputModel(
  props: () => NumberInputProps,
): NumberInputModel {
  const step = () => props().step ?? 1;
  const largeStep = () => props().largeStep ?? step() * 10;
  const parse = (text: string) => (props().parse ?? defaultParseNumber)(text);
  const format = (value: number | null) =>
    value === null ? "" : (props().format ?? defaultFormatNumber)(value);

  const isControlled = () => props().value !== undefined;
  // defaultValue 是初始种子：untrack 声明只读一次的一次性快照，
  // 父级后续改 default 不覆盖本地已输入值；reset 也回到这份初始快照。
  const initialDefaultValue = untrack(() => props().defaultValue ?? null);
  const [internalValue, setInternalValue] = createSignal<number | null>(
    initialDefaultValue,
  );
  const value = (): number | null =>
    isControlled() ? (props().value ?? null) : internalValue();

  const [focused, setFocused] = createSignal(false);
  /** 用户正在编辑时的原始文本；undefined 表示"跟随 value 派生" */
  const [draft, setDraft] = createSignal<string | undefined>();

  /**
   * 解析失败被拒绝时记下当时的 value：只要 value 不变就保持空白显示，
   * value 一旦变化就自动恢复派生文本。
   */
  const [rejected, setRejected] = createSignal<{
    value: number | null;
  } | null>(null);

  const text = createMemo((): string => {
    if (focused() && draft() !== undefined) return draft()!;
    const rejection = rejected();
    if (rejection && Object.is(rejection.value, value())) return format(null);
    return format(value());
  });

  const commit = (
    next: number | null,
    reason: NumberInputChangeReason,
    event?: Event,
  ) => {
    const details = createNumberInputChangeEventDetails(reason, event);
    props().onValueChange?.(next, details);
    if (details.isCanceled) return false;
    if (!isControlled()) setInternalValue(next);
    return true;
  };

  const commitClamped = (
    next: number,
    reason: NumberInputChangeReason,
    event?: Event,
  ) => {
    const clamped = clamp(roundToStep(next, step()), props().min, props().max);
    const accepted = commit(clamped, reason, event);
    // cancel 后不能清草稿：清掉会让 text 回落到旧值，等于把"被否决的值"
    // 从视觉上抹掉；保留草稿直到下一次合法提交/外部 value 变化。
    if (accepted && !isControlled()) setDraft(undefined);
    return accepted;
  };

  const stepBy = (
    delta: number,
    reason: NumberInputChangeReason,
    event?: Event,
  ) => {
    const base = value() ?? props().min ?? 0;
    commitClamped(base + delta, reason, event);
  };

  const canDecrement = () => {
    const min = props().min;
    return (
      !props().disabled &&
      !props().readOnly &&
      !(value() !== null && min !== undefined && value()! <= min)
    );
  };
  const canIncrement = () => {
    const max = props().max;
    return (
      !props().disabled &&
      !props().readOnly &&
      !(value() !== null && max !== undefined && value()! >= max)
    );
  };

  /** 响应原生 form reset：非受控值回到默认值，并丢弃正在编辑的临时状态。 */
  const reset = () => {
    if (!isControlled()) setInternalValue(initialDefaultValue);
    setDraft(undefined);
    setRejected(null);
  };

  return {
    step,
    largeStep,
    value,
    text,
    focused,
    setFocused,
    draft,
    setDraft,
    rejected,
    setRejected,
    isControlled,
    format,
    parse,
    commit,
    commitClamped,
    reset,
    stepBy,
    canDecrement,
    canIncrement,
  };
}
