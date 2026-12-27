import type { CalendarProps, CalendarSelected } from "./Calendar.types";

export function toDateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isBefore(a: Date, b: Date): boolean {
  return toDateOnly(a).getTime() < toDateOnly(b).getTime();
}

export function isAfter(a: Date, b: Date): boolean {
  return toDateOnly(a).getTime() > toDateOnly(b).getTime();
}

export function isBeforeOrSame(a: Date, b: Date): boolean {
  return toDateOnly(a).getTime() <= toDateOnly(b).getTime();
}

export function isAfterOrSame(a: Date, b: Date): boolean {
  return toDateOnly(a).getTime() >= toDateOnly(b).getTime();
}

export function startOfWeek(date: Date, weekStartsOn = 0): Date {
  const day = toDateOnly(date);
  const diff = (day.getDay() - weekStartsOn + 7) % 7;
  return addDays(day, -diff);
}

export function endOfWeek(date: Date, weekStartsOn = 0): Date {
  return addDays(startOfWeek(date, weekStartsOn), 6);
}

export function eachDayOfInterval(start: Date, end: Date): Date[] {
  const days: Date[] = [];
  let current = toDateOnly(start);
  const last = toDateOnly(end);
  while (current.getTime() <= last.getTime()) {
    days.push(current);
    current = addDays(current, 1);
  }
  return days;
}

export function resolveLocaleCode(
  locale?: string | { code?: string },
): string | undefined {
  if (!locale) return undefined;
  return typeof locale === "string" ? locale : locale.code;
}

export function getFirstDate(selected: CalendarSelected): Date | undefined {
  if (selected instanceof Date) return selected;
  if (Array.isArray(selected)) return selected[0];
  if (selected?.from) return selected.from;
  if (selected?.to) return selected.to;
  return undefined;
}

/**
 * Intl.DateTimeFormat 构造很贵（两个月视图有 84 个日期按钮，每次渲染都 new
 * 会明显拖慢选择/翻月）。按 "locale + options" 缓存，locale 种类有限。
 */
const dateTimeFormatCache = new Map<string, Intl.DateTimeFormat>();

function getDateTimeFormat(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale ?? ""}|${JSON.stringify(options)}`;
  const cached = dateTimeFormatCache.get(key);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat(locale, options);
  dateTimeFormatCache.set(key, formatter);
  return formatter;
}

export function formatWeekday(date: Date, locale?: string): string {
  return getDateTimeFormat(locale, { weekday: "short" }).format(date);
}

export function formatMonthYear(date: Date, locale?: string): string {
  return getDateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatMonthShort(date: Date, locale?: string): string {
  return getDateTimeFormat(locale, { month: "short" }).format(date);
}

/** 月份下拉只需要月份名，单独缓存避免和月/年标题共用 options。 */
export function formatMonthLong(date: Date, locale?: string): string {
  return getDateTimeFormat(locale, { month: "long" }).format(date);
}

/** 日期按钮的 data-day 文案；默认 locale 由 Intl 决定。 */
export function formatDay(date: Date, locale?: string): string {
  return getDateTimeFormat(locale, {}).format(date);
}

/** 日期按钮的可访问名（完整日期，含星期）；读屏需要它来区分 1 号和 1 月 1 号。 */
export function formatDayLong(date: Date, locale?: string): string {
  return getDateTimeFormat(locale, { dateStyle: "full" }).format(date);
}

/** 本地日期 → YYYY-MM-DD，用作键盘 roving 的稳定 DOM 定位键。 */
export function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getISOWeekNumber(date: Date): number {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/** 初始展示月份：受控 month > defaultMonth > 选中日期 > 今天 */
export function resolveInitialMonth(
  props: Pick<
    CalendarProps,
    "month" | "defaultMonth" | "selected" | "defaultSelected"
  >,
): Date {
  const selectedDate =
    props.selected !== undefined
      ? getFirstDate(props.selected)
      : getFirstDate(props.defaultSelected);
  return props.month ?? props.defaultMonth ?? selectedDate ?? new Date();
}
