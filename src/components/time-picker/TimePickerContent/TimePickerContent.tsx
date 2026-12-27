import { For, omit } from "solid-js";
import { PopoverContent } from "~/components/popover";
import { cn, createRefEffect } from "~/utils";
import { TimePickerColumn } from "../TimePickerColumn";
import { useTimePickerContext } from "../TimePicker/TimePicker.context";
import type { TimePickerContentProps } from "./TimePickerContent.types";
import type { JSX } from "@solidjs/web";

/**
 * TimePicker 的浮层:复用 <PopoverContent> 的定位/动画/外部点击与 Esc 关闭,
 * 内部按 `ctx.units()` 渲染各时间列。打开时把焦点移入第一列,键盘可直接操作。
 */
export function TimePickerContent(props: TimePickerContentProps): JSX.Element {
  const ctx = useTimePickerContext("TimePickerContent");
  const rest = omit(
    props,
    "side",
    "align",
    "sideOffset",
    "class",
    "children",
    "dir",
  );

  // 列容器只在浮层打开时创建(PopoverContent 内部有 <Show> + Portal),
  // 因此 ref 恰好每次打开触发一次,可以安全地把焦点移入第一列。
  // 用 createRefEffect 拿到 effect 清理:浮层在下一帧之前就被关闭时,
  // 取消这次延迟聚焦,避免对已卸载的列调用 focus()。
  const attachColumns = createRefEffect<HTMLDivElement>(() => {
    const raf = requestAnimationFrame(() => {
      const first = ctx.units()[0];
      if (!first) return;
      ctx.setActiveUnit(first);
      ctx.getColumnElement(first)?.focus();
    });
    return () => cancelAnimationFrame(raf);
  });

  return (
    <PopoverContent
      side={props.side ?? "bottom"}
      align={props.align ?? "start"}
      sideOffset={props.sideOffset}
      dir={props.dir ?? ctx.dir()}
      class={cn("w-auto p-2", props.class)}
      {...rest}
    >
      <div
        ref={attachColumns}
        data-slot="time-picker-columns"
        dir={ctx.dir()}
        class="flex items-start gap-1"
      >
        {props.children ?? (
          <For each={ctx.units()}>
            {(unit) => <TimePickerColumn unit={unit} />}
          </For>
        )}
      </div>
    </PopoverContent>
  );
}
