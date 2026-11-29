import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  omit,
  merge,
  untrack,
} from "solid-js";
import type { CheckboxProps } from "./Checkbox.types";
import { callEventHandler, clsx, createChangeEventDetails } from "~/utils";
import { classes } from "./Checkbox.styles";
import { CheckboxIndicator } from "../CheckboxIndicator";

export const Checkbox = (props: CheckboxProps) => {
  const defaultID = createUniqueId();
  const merged = merge(
    { id: defaultID, name: defaultID, defaultChecked: false } as const,
    props,
  );

  const others = createMemo(() => ({
    ...omit(
      merged,
      "name",
      "id",
      "checked",
      "defaultChecked",
      "indeterminate",
      "onChange",
      "disabled",
      "class",
      "onKeyDown",
    ),
  }));

  // defaultChecked 只作为初始种子读取一次（非受控模式的初始值）。
  const [internalChecked, setInternalChecked] = createSignal(
    untrack(() => merged.defaultChecked),
  );

  const checked = createMemo(() => merged.checked ?? internalChecked());

  let inputRef: HTMLInputElement | undefined;

  // indeterminate 只是 DOM 属性，不是 HTML 特性，必须命令式同步。
  createEffect(
    () => !!merged.indeterminate,
    (indeterminate) => {
      if (inputRef) inputRef.indeterminate = indeterminate;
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

  return (
    <>
      <span
        data-slot="checkbox"
        role="checkbox"
        tabindex={0}
        aria-checked={
          merged.indeterminate ? "mixed" : checked() ? "true" : "false"
        }
        aria-disabled={merged.disabled ? "true" : undefined}
        data-disabled={merged.disabled ? "true" : undefined}
        data-indeterminate={merged.indeterminate ? "" : undefined}
        data-checked={checked() ? "" : undefined}
        data-unchecked={checked() ? undefined : ""}
        // 自引用 aria-labelledby 只在调用方没有提供 aria-label/aria-labelledby
        // 时使用；否则它的优先级会让 aria-label 的可访问名变成空字符串。
        aria-labelledby={
          props["aria-label"] === undefined &&
          props["aria-labelledby"] === undefined
            ? merged.id
            : undefined
        }
        class={[clsx(classes, merged.class)]}
        onClick={(event) => handleClick(event)}
        onKeyDown={(event) => {
          callEventHandler(merged.onKeyDown, event);
          if (!event.defaultPrevented) handleKeyDown(event);
        }}
        {...others()}
      >
        <CheckboxIndicator checked={checked()} />
      </span>
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: 隐藏的原生 checkbox 只用于表单同步，焦点由外层 span 管理 */}
      <input
        ref={(el) => {
          inputRef = el;
        }}
        id={merged.id}
        type="checkbox"
        checked={checked()}
        tabindex={-1}
        aria-hidden="true"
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
