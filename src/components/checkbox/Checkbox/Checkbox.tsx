import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  omit,
  merge,
  onSettled,
  untrack,
} from "solid-js";
import type { CheckboxProps } from "./Checkbox.types";
import { callEventHandler, cn, createChangeEventDetails } from "~/utils";
import { classes } from "./Checkbox.styles";
import { CheckboxIndicator } from "../CheckboxIndicator";
import { useOptionalFieldContext } from "~/components/field/Field/Field.context";

export const Checkbox = (props: CheckboxProps) => {
  const field = useOptionalFieldContext();
  const defaultID = createUniqueId();
  const generatedLabelId = createUniqueId();
  const [externalLabelId, setExternalLabelId] = createSignal<string>();
  const merged = merge({ defaultChecked: false } as const, props);
  // 显式 undefined 不能击穿默认 id（merge 语义）。
  const id = () => (typeof props.id === "string" ? props.id : defaultID);

  const others = omit(
    merged as unknown as Record<string, unknown>,
    "name",
    "id",
    "checked",
    "defaultChecked",
    "indeterminate",
    "onChange",
    "onCheckedChange",
    "disabled",
    "class",
    "onClick",
    "onKeyDown",
    "aria-describedby",
    "aria-invalid",
  );

  // defaultChecked 只作为初始种子读取一次（非受控模式的初始值）：untrack 声明
  // 一次性快照，父级后续改 defaultChecked 不覆盖本地勾选状态。
  const initialDefaultChecked = untrack(() => props.defaultChecked ?? false);
  const [internalChecked, setInternalChecked] = createSignal(
    initialDefaultChecked,
  );

  const checked = createMemo(() => merged.checked ?? internalChecked());

  const describedBy = () => {
    const ids = [props["aria-describedby"], field?.describedBy()].filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
    return ids.length > 0 ? ids.join(" ") : undefined;
  };
  const invalid = () => (field?.invalid() ? "true" : props["aria-invalid"]);

  // 与 Input/Textarea 一样，把真实 id 注册给 Field；注销只清自己的 id。
  createEffect(
    () => id(),
    (next) => {
      // 同时登记禁用状态 accessor，Field 根据此自动输出 data-disabled。
      field?.registerControl(next, () => !!merged.disabled);
      return () => field?.unregisterControl(next);
    },
  );

  let inputRef: HTMLInputElement | undefined;
  let boxRef: HTMLElement | undefined;

  // indeterminate 只是 DOM 属性，不是 HTML 特性，必须命令式同步。
  createEffect(
    () => !!merged.indeterminate,
    (indeterminate) => {
      inputRef!.indeterminate = indeterminate;
    },
  );

  /**
   * 可见控件（span）的点击只是"代理"：真正承载状态的是隐藏 input。
   * 统一从 input 走一遍原生点击，这样用户点 span、点 label（原生转发到 input）
   * 两条路径完全一致，不会各改一次状态导致净变化为 0、onChange 触发两次。
   */
  const handleClick = (event: MouseEvent) => {
    if (merged.disabled) return;
    // label 有两种关联方式：
    // - <label for> 是兄弟节点：点击 label 由浏览器原生转发，span 的
    //   handleClick 根本不会执行；
    // - <label> 包住 span：浏览器会转发，同时 span 的点击也会冒泡上来。
    // 只有后一种需要取消原生转发，否则会把 input 点两次。判断依据是当前
    // 点击目标是否在这个 label 内、且 label.control 正是我们的 input。
    const target = event.target as Element | null;
    const label = target?.closest("label") as HTMLLabelElement | null;
    if (label?.control === inputRef) {
      // label 包住 span 时浏览器也会转发一次；取消原生转发，改由下面
      // 的 input.click() 统一走一次，保证 jsdom / 浏览器行为一致。
      event.preventDefault();
    }
    inputRef?.click();
  };

  /**
   * span[role=checkbox] 不会把 Space/Enter 合成 click（原生 button 才会）。
   * 键盘必须显式转到隐藏 input，才能复用同一条 onChange 路径。
   */
  const handleKeyDown = (event: KeyboardEvent) => {
    if (merged.disabled) return;
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (event.repeat) return;
    inputRef?.click();
  };

  // 可见 span 不是 labelable 元素；要拿到外部 <label> 的可访问名，只能把
  // label 的 id 作为 aria-labelledby。优先用 input.labels，jsdom/SSR 再兜底
  // 查 label[for]。
  onSettled(() => {
    const label = inputRef!.labels?.[0];
    if (!label) return;
    if (!label.id) label.id = generatedLabelId;
    setExternalLabelId(label.id);
  });

  onSettled(() => {
    const input = inputRef!;
    const form = input.form;
    if (!form) return;
    const onReset = () => {
      queueMicrotask(() => {
        if (merged.checked === undefined) {
          setInternalChecked(initialDefaultChecked);
        }
        input.checked = checked();
      });
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  });

  return (
    <>
      <span
        ref={(el) => {
          boxRef = el;
        }}
        data-slot="checkbox"
        role="checkbox"
        tabindex={merged.disabled ? -1 : 0}
        aria-checked={
          merged.indeterminate ? "mixed" : checked() ? "true" : "false"
        }
        aria-disabled={merged.disabled ? "true" : undefined}
        data-disabled={merged.disabled ? "true" : undefined}
        data-indeterminate={merged.indeterminate ? "" : undefined}
        data-checked={checked() ? "" : undefined}
        data-unchecked={checked() ? undefined : ""}
        // 指向真正的外部 <label>，而不是没有文本的隐藏 input；没有外部
        // label 时保持 undefined，由调用方用 aria-label/labelledby 命名。
        aria-labelledby={
          props["aria-label"] === undefined
            ? (props["aria-labelledby"] ?? externalLabelId())
            : undefined
        }
        aria-describedby={describedBy()}
        aria-invalid={invalid()}
        class={[cn(classes, merged.class)]}
        onClick={(event) => handleClick(event)}
        onKeyDown={(event) => {
          callEventHandler(merged.onKeyDown, event);
          if (!event.defaultPrevented) handleKeyDown(event);
        }}
        {...others}
      >
        <CheckboxIndicator checked={checked()} />
      </span>
      <input
        ref={(el) => {
          inputRef = el;
        }}
        id={id()}
        type="checkbox"
        checked={checked()}
        tabindex={-1}
        // inert 而不是 aria-hidden：程序化 click()/label 转发仍能切换，但不会
        // 把焦点移进隐藏 input（aria-hidden + focus 会被 Chrome 拦截并告警）。
        inert
        name={merged.name}
        class="sr-only"
        disabled={merged.disabled}
        // 隐藏 input 是表单语义与 `<label for>` 原生转发的落点，
        // 它的变化必须回写到组件状态，否则会出现
        // 「可见 span 显示已勾选、input.checked 仍是 false」的脱节
        // （表单提交拿不到值，label 的转发也会被下一次点击翻回去）。
        // 隐藏 input 是唯一的变更入口：用户点 span 会转发到这里，
        // `<label for>` 的原生转发也落在这里，因此不会双触发
        onChange={(event) => {
          if (merged.disabled) return;
          boxRef!.focus({ preventScroll: true });
          callEventHandler(merged.onChange, event);
          if (event.defaultPrevented) {
            event.currentTarget.checked = checked();
            return;
          }
          const next = event.currentTarget.checked;
          const details = createChangeEventDetails(
            "input-change",
            event,
            event.currentTarget,
          );
          merged.onCheckedChange?.(next, details);
          // cancel 或父级不采纳：原生 click 已把 DOM 翻成 next，memo 不变就不会
          // 重跑，导致可见 UI 未勾选、FormData 却提交 "on"。把 DOM 复位到当前值。
          if (!details.isCanceled && merged.checked === undefined) {
            setInternalChecked(next);
          }
          if (details.isCanceled || merged.checked !== undefined) {
            event.currentTarget.checked = checked();
          }
        }}
      />
    </>
  );
};
