import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { TimePickerOptionProps } from "./TimePickerOption.types";
import type { JSX } from "@solidjs/web";

/**
 * 时间列里的一项,渲染为 `role="option"`。
 *
 * 焦点在列(listbox)上,选项自身不可聚焦,交互由调用方通过 `onSelect` 处理;
 * 状态通过 data-selected / data-disabled 暴露给样式。
 */
export function TimePickerOption(props: TimePickerOptionProps): JSX.Element {
  const rest = createMemo(() => ({
    ...omit(
      props,
      "value",
      "id",
      "selected",
      "disabled",
      "class",
      "children",
      "onSelect",
    ),
  }));

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 选项键盘由列容器统一处理（焦点在列上、用 aria-activedescendant 高亮）
    <div
      {...rest()}
      id={props.id}
      role="option"
      tabindex={-1}
      aria-selected={
        props.selected === undefined
          ? undefined
          : props.selected
            ? "true"
            : "false"
      }
      aria-disabled={
        props.disabled === undefined
          ? undefined
          : props.disabled
            ? "true"
            : "false"
      }
      data-value={String(props.value)}
      data-selected={props.selected ? "true" : undefined}
      data-highlighted={props.selected ? "true" : undefined}
      data-disabled={props.disabled ? "" : undefined}
      class={clsx(
        "flex h-8 w-full cursor-pointer items-center justify-center rounded-md text-sm tabular-nums select-none",
        "hover:bg-muted",
        "data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground data-[selected=true]:hover:bg-primary",
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        props.class,
      )}
      onClick={(event) => props.onSelect?.(event)}
    >
      {props.children ?? String(props.value)}
    </div>
  );
}
