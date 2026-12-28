import {
  createEffect,
  createMemo,
  createSignal,
  omit,
  untrack,
} from "solid-js";
import { ChevronDown } from "@lucide/solid";
import { Calendar } from "~/components/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/popover";
import { cn } from "~/utils";
import type { DatePickerProps } from "./DatePicker.types";
import type { JSX } from "@solidjs/web";

const PLACEHOLDERS: Record<string, string> = {
  en: "Pick a date",
  zh: "选择日期",
  ja: "日付を選択",
  ko: "날짜 선택",
  fr: "Choisir une date",
  de: "Datum auswählen",
  es: "Elegir una fecha",
};

const NAV_LABELS: Record<string, { previous: string; next: string }> = {
  en: { previous: "Previous month", next: "Next month" },
  zh: { previous: "上个月", next: "下个月" },
  ja: { previous: "前の月", next: "次の月" },
  ko: { previous: "이전 달", next: "다음 달" },
  fr: { previous: "Mois précédent", next: "Mois suivant" },
  de: { previous: "Vorheriger Monat", next: "Nächster Monat" },
  es: { previous: "Mes anterior", next: "Mes siguiente" },
};

function languageOf(locale?: string): string | undefined {
  return locale?.toLowerCase().split(/[-_]/)[0];
}

function placeholderFor(locale?: string): string {
  const language = languageOf(locale) ?? "en";
  return PLACEHOLDERS[language] ?? PLACEHOLDERS.en!;
}

function navLabelsFor(locale?: string): { previous: string; next: string } {
  const language = languageOf(locale) ?? "en";
  return NAV_LABELS[language] ?? NAV_LABELS.en!;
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
    "dir",
    "previousMonthLabel",
    "nextMonthLabel",
  );

  // defaultValue 只读一次作为初始值：untrack 声明一次性快照，父级后续改
  // default 不覆盖本地选择；null 是受控空值，undefined 才是非受控。
  const [internalValue, setInternalValue] = createSignal<Date | null>(
    untrack(() => props.defaultValue ?? null),
  );
  const [open, setOpen] = createSignal(false);
  const isControlled = () => props.value !== undefined;
  const value = createMemo<Date | undefined>(() => {
    const next = isControlled() ? props.value : internalValue();
    return next ?? undefined;
  });

  const setValue = (date: Date | undefined) => {
    const next = date ?? null;
    if (!isControlled()) setInternalValue(next);
    props.onValueChange?.(next);
  };

  const localeCode = createMemo(() =>
    typeof props.locale === "string" ? props.locale : props.locale?.code,
  );
  const navLabels = createMemo(() => navLabelsFor(localeCode()));

  // month 由 DatePicker 自己维护：用户翻月只改 month，选值或外部 value 变化时
  // 再把 month 对齐到新日期；不再依赖 Calendar 的 defaultMonth 快照。
  // month 是“随 value 派生、可被用户翻月覆盖”的派生-写回状态：
  // 用函数形式声明依赖，外部 value 变化时重新对齐。
  const [month, setMonth] = createSignal<Date | undefined>(() => value());
  createEffect(
    () => value(),
    (next) => {
      if (next) setMonth(next);
    },
  );

  // 文档默认值：调用方原样透传可选 prop（`placeholder={props.placeholder}`）时
  // 可能是显式 undefined，这里统一归一
  const placeholder = () => props.placeholder ?? placeholderFor(localeCode());

  // 按 locale 缓存 formatter；不要每次 displayText 求值都新建 Intl 对象。
  const formatter = createMemo(
    () =>
      new Intl.DateTimeFormat(localeCode(), {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
  );
  const displayText = createMemo(() => {
    const date = value();
    if (!date) return placeholder();
    return props.formatDate
      ? props.formatDate(date, localeCode())
      : formatter().format(date);
  });

  return (
    <Popover open={open()} onOpenChange={setOpen} modal>
      <PopoverTrigger
        variant="outline"
        disabled={props.disabled}
        dir={props.dir}
        data-empty={value() === undefined ? "true" : undefined}
        class={[
          cn(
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
        dir={props.dir}
        class={cn("w-auto p-0", props.contentClass)}
      >
        <Calendar
          mode="single"
          selected={value() ?? null}
          onSelect={(date) => {
            setValue(date as Date | undefined);
            // 选完日期后关闭浮层，交互上和常见 DatePicker 一致。
            // shadcn 原始示例由 Popover 自己保持打开，用户可按需改写。
            setOpen(false);
          }}
          month={month()}
          onMonthChange={setMonth}
          dir={props.dir}
          previousMonthLabel={props.previousMonthLabel ?? navLabels().previous}
          nextMonthLabel={props.nextMonthLabel ?? navLabels().next}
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
