import {
  createEffect,
  createSignal,
  createUniqueId,
  omit,
  merge,
} from "solid-js";
import type { InputProps } from "./Input.types";
import { cn, forwardRef, mergeRefs } from "~/utils";
import type { JSX } from "@solidjs/web";
import { useOptionalFieldContext } from "~/components/field/Field/Field.context";

export const Input = (props: InputProps) => {
  const field = useOptionalFieldContext();
  const fallbackId = createUniqueId();
  const merged = merge({ id: fallbackId, type: "text" } as const, props);

  // 控件 id 只由自己决定（显式 id 或 fallback）：不能回读 field.controlId，
  // 否则同组多个控件会互相收养 id，注册表与 FieldLabel 的 for 会指向错控件。
  const inputId = () =>
    (typeof props.id === "string" ? props.id : undefined) ??
    (typeof merged.id === "string" ? merged.id : fallbackId);

  const others = omit(
    merged,
    "id",
    "aria-describedby",
    "aria-labelledby",
    "aria-invalid",
    "value",
    "defaultValue",
    "type",
    "onInput",
    "onChange",
    "class",
    "ref",
  );

  // 控件挂载后把真实 id 注册给 Field；FieldLabel 的 for 会跟着更新。
  createEffect(
    () => inputId(),
    (next) => {
      // 同时登记禁用状态 accessor，Field 根据此自动输出 data-disabled。
      field?.registerControl(next, () => !!merged.disabled);
      return () => field?.unregisterControl(next);
    },
  );

  const describedBy = () => {
    const ids = [props["aria-describedby"], field?.describedBy()].filter(
      (id): id is string => typeof id === "string" && id.length > 0,
    );
    return ids.length > 0 ? ids.join(" ") : undefined;
  };
  const labelledBy = () => {
    const ids = [props["aria-labelledby"], field?.labelId()].filter(
      (id): id is string => typeof id === "string" && id.length > 0,
    );
    return ids.length > 0 ? ids.join(" ") : undefined;
  };
  const invalid = () => (field?.invalid() ? "true" : props["aria-invalid"]);

  /**
   * number 输入框在编辑过程中会经历 ""、"-"、"-."、"1e" 这类中间态；
   * 直接 Number() 会把它们变成 0/NaN，既让空串误报 0，也让负数根本输入不进去。
   * 中间态不回调，交给原生 input 保留文本，等成为合法数字再上报。
   */
  const parseNumber = (raw: string): number | undefined => {
    const isIntermediate =
      raw === "" ||
      raw === "-" ||
      raw === "+" ||
      raw === "." ||
      raw === "-." ||
      raw === "+." ||
      raw.endsWith(".") ||
      /[eE][+-]?$/.test(raw);
    if (isIntermediate) return undefined;
    // type=number 的原生 value 已经被浏览器清洗过，非数字输入会变成 ""；
    // 走到这里的 raw 一定是可解析的完整数字。
    return Number(raw);
  };

  const emit = (
    handler: ((value: string | number, event: Event) => void) | undefined,
    raw: string,
    event: Event,
  ) => {
    if (!handler) return;
    if (merged.type !== "number") {
      handler(raw, event);
      return;
    }
    const parsed = parseNumber(raw);
    if (parsed !== undefined) handler(parsed, event);
  };

  const isControlled = () => merged.value !== undefined;

  // 先声明元素引用：下面的复位 effect 会在挂载后读取它。
  let inputRef: HTMLInputElement | undefined;

  /**
   * 受控语义：父组件没有采纳新值时，原生 input 已经被改掉了，必须显式复位，
   * 否则可见值会与 props.value 永久脱节。
   *
   * 复位不能写在 input 处理器里：Solid 2 的 props 读取在同一事件批次内仍返回
   * 旧值，会把「父组件已采纳」误判成拒绝并先把文本闪回旧值（浏览器里表现为
   * 光标跳到末尾）。handler 只敲一次 tick，让 effect 在批次结束后比对。
   */
  const [syncTick, setSyncTick] = createSignal(0);

  createEffect(
    () => ({ value: merged.value, type: merged.type, tick: syncTick() }),
    ({ value, type }) => {
      if (value === undefined || !inputRef) return;
      // number 的中间态（"-"、"." 等）本来就不会回调，不能在这一步擦掉。
      if (type === "number" && parseNumber(inputRef.value) === undefined)
        return;
      const expected = String(value);
      if (inputRef.value !== expected) inputRef.value = expected;
    },
  );

  const handleInput: JSX.IntrinsicElements["input"]["onInput"] = (e) => {
    emit(
      merged.onInput as
        | ((value: string | number, event: Event) => void)
        | undefined,
      e.target.value,
      e,
    );
    setSyncTick((tick) => tick + 1);
  };

  const handleChange: JSX.IntrinsicElements["input"]["onChange"] = (e) => {
    emit(
      merged.onChange as
        | ((value: string | number, event: Event) => void)
        | undefined,
      e.target.value,
      e,
    );
    setSyncTick((tick) => tick + 1);
  };

  // defaultValue 是 DOM 属性而不是 JSX attribute；非受控时由 effect 命令式写入，
  // 这样原生 form.reset() 能恢复到初始值。读值放在 compute 阶段，避免在
  // ref 回调（未跟踪作用域）里直接读 merge 视图而触发 STRICT_READ_UNTRACKED。
  createEffect(
    () => (isControlled() ? undefined : merged.defaultValue),
    (next) => {
      if (next !== undefined && inputRef) inputRef.defaultValue = String(next);
    },
  );

  const setInputRef = (el: Element) => {
    inputRef = el as HTMLInputElement;
  };

  // ref 不是响应式数据，只在元素创建时读取一次；用共享的 forwardRef 转发，
  // 避免在未跟踪的 ref 表达式里直接读 merge 视图。
  const forwardedRef = forwardRef<HTMLInputElement>(() => props.ref);

  return (
    <input
      type={props.type ?? "text"}
      id={inputId()}
      aria-describedby={describedBy()}
      aria-labelledby={labelledBy()}
      aria-invalid={invalid()}
      // 受控只写 value；非受控交给原生 defaultValue，form.reset() 才能生效。
      {...(isControlled() ? { value: merged.value } : {})}
      ref={mergeRefs(setInputRef, forwardedRef)}
      data-slot="input"
      class={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        merged.class,
      )}
      onInput={handleInput}
      onChange={handleChange}
      {...others}
    />
  );
};
