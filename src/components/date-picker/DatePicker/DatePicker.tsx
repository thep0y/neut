import {
  untrack,
  createEffect,
  createMemo,
  createSignal,
  omit,
} from "solid-js";
import { ChevronDown } from "@lucide/solid";
import { Calendar } from "~/components/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/popover";
import { clsx } from "~/utils";
import type { DatePickerProps } from "./DatePicker.types";
import type { JSX } from "@solidjs/web";

function defaultFormatDate(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

/**
 * Date Picker：shadcn Base UI 版本 Date Picker 的 SolidJS 移植。
 *
 * shadcn 的 Base UI Date Picker 本身不是单个 Root 组件，而是由 Popover + Calendar
 * 组合而成。这里把它封装成一个开箱即用的 <DatePicker>，底层仍使用本仓库的
 * <Popover> 和 <Calendar>；如果你想完全复刻 shadcn 的「组合式」用法，也可以直接
 * 绕过这个封装，自己写 Popover + Calendar。
 */
export function DatePicker(props: DatePickerProps): JSX.Element {
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "placeholder",
    "disabled",
    "min",
    "max",
    "locale",
    "formatDate",
    "showOutsideDays",
    "weekStartsOn",
    "captionLayout",
    "buttonVariant",
    "classNames",
    "side",
    "align",
    "sideOffset",
    "contentClass",
    "calendarClass",
    "class",
    "style",
  );

  // defaultValue 是非受控初始值：只取首帧快照（default* 契约）。组件体顶层
  // 直接读响应式 prop 会触发 Solid 2 的 STRICT_READ_UNTRACKED，用 untrack
  // 明确表达"一次性快照"而不是漏掉依赖。
  const [internalValue, setInternalValue] = createSignal<Date | undefined>(
    untrack(() => props.defaultValue),
  );
  const [open, setOpen] = createSignal(false);
  const value = createMemo(() =>
    props.value !== undefined ? props.value : internalValue(),
  );

  const setValue = (date: Date | undefined) => {
    if (props.value === undefined) setInternalValue(date);
    props.onValueChange?.(date);
  };

  const localeCode = createMemo(() =>
    typeof props.locale === "string" ? props.locale : props.locale?.code,
  );

  // 文档默认值：调用方原样透传可选 prop（`placeholder={props.placeholder}`）时
  // 可能是显式 undefined，这里统一归一
  // month 由 DatePicker 自己维护：用户翻月只改 month，选值或外部 value 变化时
  // 再把 month 对齐到新日期；不再依赖 Calendar 的 defaultMonth 快照。
  const [month, setMonth] = createSignal<Date | undefined>(
    untrack(() => value()),
  );
  createEffect(
    () => value(),
    (next) => {
      if (next) setMonth(next);
    },
  );

  const placeholder = () => props.placeholder ?? "Pick a date";

  const displayText = createMemo(() => {
    const date = value();
    if (!date) return placeholder();
    return (props.formatDate ?? defaultFormatDate)(date, localeCode());
  });

  return (
    <Popover open={open()} onOpenChange={setOpen}>
      <PopoverTrigger
        variant="outline"
        disabled={props.disabled}
        data-empty={value() === undefined ? "true" : undefined}
        class={[
          clsx(
            "w-53 justify-between text-left font-normal",
            "data-[empty=true]:text-muted-foreground",
            props.class,
          ),
        ]}
        // style 是 BaseProps 的公开 prop：class（含数组/对象形式）落在 trigger 上，
        // style 也必须一起应用，否则会被静默丢弃
        style={props.style}
      >
        <span class="truncate">{displayText()}</span>
        <ChevronDown data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent
        side={props.side ?? "bottom"}
        align={props.align ?? "start"}
        sideOffset={props.sideOffset}
        class={clsx("w-auto p-0", props.contentClass)}
      >
        <Calendar
          mode="single"
          selected={value()}
          onSelect={(date) => {
            setValue(date as Date | undefined);
            // 选完日期后关闭浮层，交互上和常见 DatePicker 一致。
            // shadcn 原始示例由 Popover 自己保持打开，用户可按需改写。
            setOpen(false);
          }}
          month={month()}
          onMonthChange={setMonth}
          min={props.min}
          max={props.max}
          // Solid 2 的 merge 会让显式 undefined 覆盖 Calendar 的默认 true；
          // 这里归一，保证 DatePicker 默认与 Calendar/shadcn 一致显示非本月日期。
          showOutsideDays={props.showOutsideDays ?? true}
          weekStartsOn={props.weekStartsOn}
          captionLayout={props.captionLayout}
          buttonVariant={props.buttonVariant}
          locale={props.locale}
          classNames={props.classNames}
          class={props.calendarClass}
          {...rest}
        />
      </PopoverContent>
    </Popover>
  );
}
