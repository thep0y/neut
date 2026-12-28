import { createEffect, createSignal, createUniqueId, omit } from "solid-js";
import type { TextareaProps } from "./Textarea.types";
import { callEventHandler, cn } from "~/utils";
import { useOptionalFieldContext } from "~/components/field/Field/Field.context";

export const Textarea = (props: TextareaProps) => {
  const field = useOptionalFieldContext();
  const fallbackId = createUniqueId();
  // 控件 id 只由自己决定（显式 id 或 fallback）：不能回读 field.controlId，
  // 否则同组多个控件会互相收养 id，注册表与 FieldLabel 的 for 会指向错控件。
  const textareaId = () =>
    (typeof props.id === "string" ? props.id : undefined) ?? fallbackId;

  const others = omit(
    props,
    "id",
    "class",
    "onInput",
    "onValueChange",
    "aria-describedby",
    "aria-labelledby",
    "aria-invalid",
  );

  // 和 Input 一样把真实 id 注册给 Field；FieldLabel 的 for 会跟着更新。
  createEffect(
    () => textareaId(),
    (next) => {
      // 同时登记禁用状态 accessor，Field 根据此自动输出 data-disabled。
      field?.registerControl(next, () => !!props.disabled);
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
   * 受控语义：父组件没有采纳新值时，原生 textarea 已经把 DOM 改掉了。
   * Solid 的 value 绑定只在信号变化时写回，因此必须显式复位。
   *
   * 复位不能写在 input 处理器里：Solid 2 的 props 读取在同一个事件批次内
   * 仍返回旧值，会把「父组件已采纳」误判成拒绝并闪回旧文本。改为在
   * handler 里敲一次 tick，让 effect 在批次结束后带着最新 props.value 比对。
   */
  let textareaEl: HTMLTextAreaElement | undefined;
  const [syncTick, setSyncTick] = createSignal(0);

  createEffect(
    () => ({ value: props.value, tick: syncTick() }),
    ({ value }) => {
      if (value === undefined || !textareaEl) return;
      const expected = String(value);
      if (textareaEl.value !== expected) textareaEl.value = expected;
    },
  );

  return (
    <textarea
      ref={(el) => {
        textareaEl = el;
      }}
      id={textareaId()}
      aria-describedby={describedBy()}
      aria-labelledby={labelledBy()}
      aria-invalid={invalid()}
      data-slot="textarea"
      class={[
        cn(
          "flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
          props.class,
        ),
      ]}
      onInput={(event) => {
        callEventHandler(props.onInput, event);
        props.onValueChange?.(event.currentTarget.value, event);
        setSyncTick((tick) => tick + 1);
      }}
      {...others}
    />
  );
};
