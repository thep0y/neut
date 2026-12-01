import { untrack, createContext, createSignal, useContext } from "solid-js";
import { createChangeEventDetails } from "~/utils";
import {
  formatTime as formatTimeValue,
  getTimePickerPlaceholder,
  getUnitLabel,
  getUnitOptions,
  getUnitValue as getUnitValueFromDate,
  getUnits,
  type TimePickerConfig,
  withUnit,
} from "./time-picker.utils";
import type {
  TimePickerChangeEventDetails,
  TimePickerChangeReason,
  TimePickerContextValue,
  TimePickerHourCycle,
  TimePickerUnit,
} from "./TimePicker.types";

/** createTimePickerState 的输入:TimePickerProps 的运行时形态 */
export interface TimePickerStateProps {
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (
    value: Date | undefined,
    details: TimePickerChangeEventDetails,
  ) => void;
  hourCycle?: TimePickerHourCycle;
  showSeconds?: boolean;
  hourStep?: number;
  minuteStep?: number;
  secondStep?: number;
  locale?: string;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  formatTime?: (date: Date) => string;
  dir?: "ltr" | "rtl" | "auto";
}

/**
 * TimePicker 的唯一状态源:选中时间(受控/非受控)与列交互所需的派生数据。
 *
 * 传入的 `props` 是响应式代理(直接传根组件的 props),所有 accessor 读取到
 * 的都是最新值。组件根只负责组装 Provider,
 * 时间换算等纯逻辑收敛在 time-picker.utils.ts。
 */
export function createTimePickerState(
  props: TimePickerStateProps,
): TimePickerContextValue {
  // defaultValue 是非受控初始值：只取首帧快照（default* 契约）。组件体顶层
  // 直接读响应式 prop 会触发 Solid 2 的 STRICT_READ_UNTRACKED，这里用 untrack
  // 明确表达"一次性快照"。
  const [internalValue, setInternalValue] = createSignal<Date | undefined>(
    untrack(() => props.defaultValue),
  );
  const isControlled = () => props.value !== undefined;
  const value = () => (isControlled() ? props.value : internalValue());

  // 无值时以组件创建时刻为基准:只改被操作的字段,其余字段(含日期)保持
  const baseDate = new Date();

  const hourCycle = (): TimePickerHourCycle => props.hourCycle ?? 24;
  const showSeconds = () => props.showSeconds === true;

  const config = (): TimePickerConfig => ({
    hourCycle: hourCycle(),
    showSeconds: showSeconds(),
    hourStep: props.hourStep ?? 1,
    minuteStep: props.minuteStep ?? 1,
    secondStep: props.secondStep ?? 1,
    locale: props.locale,
  });

  const units = () => getUnits(config());

  const [activeUnit, setActiveUnit] = createSignal<
    TimePickerUnit | undefined
  >();
  const columnElements = new Map<TimePickerUnit, HTMLElement>();

  const setUnitValue: TimePickerContextValue["setUnitValue"] = (
    unit,
    unitValue,
    options,
  ) => {
    if (props.disabled || props.readOnly) return;
    const current = value() ?? baseDate;
    const next = withUnit(current, unit, unitValue, hourCycle());

    // 先通知外部:onValueChange 中 cancel() 可阻止组件提交本次变更
    const details = createChangeEventDetails<TimePickerChangeReason>(
      options?.reason ?? "none",
      options?.event,
      options?.trigger,
    );
    props.onValueChange?.(next, details);
    if (details.isCanceled) return;

    if (!isControlled()) setInternalValue(next);
  };

  return {
    value,
    setUnitValue,
    hourCycle,
    showSeconds,
    units,
    disabled: () => props.disabled === true,
    readOnly: () => props.readOnly === true,
    placeholder: () =>
      props.placeholder ?? getTimePickerPlaceholder(props.locale),
    dir: () => props.dir,
    formatTime: (date) =>
      props.formatTime
        ? props.formatTime(date)
        : formatTimeValue(date, config()),
    getOptions: (unit) => getUnitOptions(unit, config()),
    getUnitValue: (unit) => getUnitValueFromDate(value(), unit, hourCycle()),
    getUnitLabel: (unit) => getUnitLabel(unit, props.locale),
    activeUnit,
    setActiveUnit,
    registerColumn: (unit, element) => {
      columnElements.set(unit, element);
      return () => {
        if (columnElements.get(unit) === element) columnElements.delete(unit);
      };
    },
    getColumnElement: (unit) => columnElements.get(unit),
  };
}

const TimePickerContext = createContext<TimePickerContextValue | null>(null);

export function useTimePickerContext(
  component: string,
): TimePickerContextValue {
  const ctx = useContext(TimePickerContext);
  if (!ctx) {
    throw new Error(`<${component}> 必须渲染在 <TimePicker> 内部`);
  }
  return ctx;
}

export { TimePickerContext };
