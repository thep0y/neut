import { createMemo, createSignal, omit, merge } from "solid-js";
import type { SwitchProps } from "./Switch.types";
import {
  callEventHandler,
  clsx,
  createChangeEventDetails,
  dataBoolean,
} from "~/utils";
import { classes } from "./Switch.styles";

export const Switch = (props: SwitchProps) => {
  const merged = merge({ size: "md" } as const, props);

  const others = omit(
    merged,
    "id",
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "size",
    "disabled",
    "name",
    "value",
    "class",
    "onClick",
    "onKeyDown",
  );

  // defaultChecked 用 writable derived signal，setter 覆盖成本地勾选状态。
  const [internalChecked, setInternalChecked] = createSignal(
    () => merged.defaultChecked ?? false,
  );

  const toggle = (event: Event | undefined, reason: "press" | "keyboard") => {
    const next = !checked();
    const details = createChangeEventDetails(
      reason,
      event,
      event?.currentTarget as Element | undefined,
    );
    merged.onCheckedChange?.(next, details);
    if (details.isCanceled) return;
    if (merged.checked === undefined) setInternalChecked(next);
  };

  const handleClick = (event: MouseEvent) => {
    callEventHandler(merged.onClick, event);
    if (event.defaultPrevented || merged.disabled) return;
    toggle(event, "press");
  };

  /**
   * span + role="switch" 不会像原生 button 那样把 Space/Enter 合成 click，
   * 因此必须显式处理。Space 是 ARIA switch 的必需键；Enter 对齐 shadcn 的
   * button 实现。先让用户 onKeyDown 跑，用户 preventDefault 表示自行处理。
   */
  const handleKeyDown = (event: KeyboardEvent) => {
    callEventHandler(merged.onKeyDown, event);
    if (event.defaultPrevented || merged.disabled) return;
    if (event.key !== " " && event.key !== "Enter") return;

    event.preventDefault();
    if (event.repeat) return;
    toggle(event, "keyboard");
  };

  const checked = createMemo(() =>
    merged.checked !== undefined ? merged.checked : internalChecked(),
  );

  return (
    <>
      <span
        data-slot="switch"
        data-size={merged.size}
        data-checked={checked() ? "" : undefined}
        data-unchecked={checked() ? undefined : ""}
        data-disabled={
          merged.disabled === undefined
            ? undefined
            : merged.disabled
              ? "true"
              : "false"
        }
        role="switch"
        tabindex={merged.disabled ? -1 : 0}
        // 与 Checkbox 一致：只有调用方没有显式可访问名时才自引用隐藏 input 的 id
        // （id 由调用方提供；没有 id 时不输出该属性）。
        aria-labelledby={
          props["aria-label"] === undefined &&
          props["aria-labelledby"] === undefined
            ? merged.id
            : undefined
        }
        aria-checked={dataBoolean(checked())}
        aria-disabled={
          merged.disabled === undefined
            ? undefined
            : merged.disabled
              ? "true"
              : "false"
        }
        class={[clsx(classes.switch, merged.class)]}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        {...others}
      >
        <span
          data-slot="switch-thumb"
          class={classes.thumb}
          data-checked={checked() ? "" : undefined}
          data-unchecked={checked() ? undefined : ""}
        />
      </span>
      {/* 隐藏 input 放在可见 span 之外：role=switch 元素内再嵌可交互 input 会触发
        axe 的 nested-interactive；表单语义与 label for 转发不受影响。 */}
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: 隐藏的原生 checkbox 只用于表单同步，焦点由外层 span 管理 */}
      <input
        id={merged.id}
        tabindex={-1}
        aria-hidden="true"
        type="checkbox"
        checked={checked()}
        name={merged.name}
        value={merged.value}
        class="sr-only"
        disabled={merged.disabled}
        // 隐藏 input 是表单语义与 <label for> 原生转发的唯一变更入口：
        // 原生激活会直接翻转 DOM.checked，必须回写组件状态，否则可见 UI 与
        // FormData 会永久分裂（Solid 的 checked={} 绑定不会从 DOM 回读）。
        onChange={(event) => {
          if (merged.disabled) return;
          const next = event.currentTarget.checked;
          const details = createChangeEventDetails(
            "press",
            event,
            event.currentTarget,
          );
          merged.onCheckedChange?.(next, details);
          // cancel 或受控父级不采纳：原生 click 已把 DOM 翻成 next，
          // 把 DOM 复位到当前模型值，避免 UI 与表单状态脱节。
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
