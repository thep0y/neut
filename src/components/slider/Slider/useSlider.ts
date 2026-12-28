import { createMemo, createSignal, untrack } from "solid-js";
import type { SliderProps } from "./Slider.types";
import { createChangeEventDetails } from "~/utils";
import type { NonNullableProps } from "~/types";

function decimalPlaces(value: number): number {
  const text = String(value);
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

export const useSlider = <T extends number | number[]>({
  local,
}: {
  local: NonNullableProps<
    Pick<
      SliderProps<T>,
      | "defaultValue"
      | "value"
      | "max"
      | "min"
      | "step"
      | "orientation"
      | "dir"
      | "onValueChange"
      | "disabled"
    >,
    "max" | "min" | "step" | "orientation" | "dir" | "disabled"
  >;
}) => {
  // 以下两项都由初始传入值一次性决定，运行时不再改变（后续变化由 values() 派生）：
  // - isArray：输出形态（单值 / 多值）只看初始值；
  // - internalValues 的默认种子：父级后续改 defaultValue 不应覆盖本地拖动结果。
  // 顶层直接读 props/merge 视图会触发 STRICT_READ_UNTRACKED，用 untrack 声明一次性快照。
  const isArrayValue = untrack(() =>
    Array.isArray(local.value ?? local.defaultValue),
  );
  const isArray = () => isArrayValue;

  // 将外部的 T 统一转为内部 number[]
  const toArray = (v: T | undefined): number[] => {
    if (v === undefined) return [local.min];
    return Array.isArray(v) ? v : [v as number];
  };

  // 受控 / 非受控模式
  const isControlled = () => local.value !== undefined;

  const [internalValues, setInternalValues] = createSignal<number[]>(
    untrack(() => toArray(local.defaultValue)),
  );

  const values = createMemo<number[]>(() =>
    isControlled() ? toArray(local.value) : internalValues(),
  );

  // 将内部 number[] 还原为外部类型 T
  const toExternal = (arr: number[]): T => (isArray() ? arr : arr[0]) as T;

  // 当前被拖拽的 thumb 索引
  const [activeThumbIndex, setActiveThumbIndex] = createSignal(0);

  // track DOM 引用（由 SliderTrack 注入）
  let trackEl: HTMLDivElement | undefined;
  const trackRef = () => trackEl;
  const setTrackRef = (el: HTMLDivElement) => {
    trackEl = el;
  };

  /** 保留 step 与 min 中较高的小数位，避免带小数的 min 被 step 精度截断 */
  const stepDecimals = createMemo(() => {
    return Math.max(decimalPlaces(local.step), decimalPlaces(local.min));
  });

  /** 将原始数值 snap 到 step 并 clamp 到 [min, max] */
  const snapValue = (raw: number) => {
    const { min, max, step } = local;
    const snapped = Math.round((raw - min) / step) * step + min;
    const fixed = parseFloat(snapped.toFixed(stepDecimals()));
    return Math.min(max, Math.max(min, fixed));
  };

  const updateValue = (
    index: number,
    rawValue: number,
    event?: Event,
    reason: "drag" | "keyboard" = "drag",
  ) => {
    const next = values().slice();
    let snapped = snapValue(rawValue);

    // 防止 thumbs 交叉（多 thumb 场景）
    if (index > 0 && snapped <= next[index - 1]) {
      snapped = snapValue(next[index - 1] + local.step);
    }
    if (index < next.length - 1 && snapped >= next[index + 1]) {
      snapped = snapValue(next[index + 1] - local.step);
    }

    next[index] = snapped;

    const details = createChangeEventDetails(
      reason,
      event,
      event?.currentTarget as Element | undefined,
    );
    local.onValueChange?.(toExternal(next), details);
    if (!details.isCanceled && !isControlled()) setInternalValues(next);
  };

  const context = {
    values,
    min: () => local.min,
    max: () => local.max,
    step: () => local.step,
    orientation: () => local.orientation,
    dir: () => local.dir,
    disabled: () => local.disabled,
    activeThumbIndex,
    setActiveThumbIndex,
    updateValue,
    trackRef,
    setTrackRef,
  };

  return { context };
};
