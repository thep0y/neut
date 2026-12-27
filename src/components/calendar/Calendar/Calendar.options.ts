/**
 * Calendar 的日期可用性与下拉选项计算。
 *
 * 单一职责：纯函数地判断「某天能不能选」，以及生成月份/年份下拉的选项列表。
 * 不持有信号、不渲染，因此 `min` / `max` / `disabled` 的每种组合都能独立单测。
 */

import {
  isAfter,
  isAfterOrSame,
  isBefore,
  isBeforeOrSame,
  isSameDay,
  startOfMonth,
} from "./Calendar.utils";

import type { CalendarDayMatcher } from "./Calendar.types";

/** `disabled` prop 的形态 */
type CalendarDisabled =
  boolean | CalendarDayMatcher | CalendarDayMatcher[] | undefined;

export interface DateBounds {
  min?: Date;
  max?: Date;
}

/**
 * 某天是否不可选。
 * 优先级：`disabled === true` > `min` / `max` 区间 > `disabled(day)` 函数。
 */
export function isDayDisabled(
  day: Date,
  { disabled, min, max }: DateBounds & { disabled?: CalendarDisabled },
): boolean {
  if (disabled === true) return true;
  // min/max 是硬边界：disabled 函数只能额外禁用，不能把边界外的日期放回来。
  if (min && isBefore(day, min)) return true;
  if (max && isAfter(day, max)) return true;
  if (disabled === undefined || disabled === false) return false;
  const matchers = Array.isArray(disabled) ? disabled : [disabled];
  return matchers.some((matcher) => matchesMatcher(day, matcher));
}

/**
 * 判断单条 matcher 是否命中；区间端点都按“日”粒度包含。
 * 多个边界按 AND 校验集中在此，拆开后早退分支重复且不易核对组合语义。
 */
function matchesMatcher(day: Date, matcher: CalendarDayMatcher): boolean {
  if (typeof matcher === "function") return matcher(day);
  if (matcher instanceof Date) return isSameDay(day, matcher);

  if ("dayOfWeek" in matcher && matcher.dayOfWeek) {
    return matcher.dayOfWeek.includes(day.getDay());
  }
  let matchedBound = false;
  if ("before" in matcher && matcher.before) {
    matchedBound = true;
    if (!isBefore(day, matcher.before)) return false;
  }
  if ("after" in matcher && matcher.after) {
    matchedBound = true;
    if (!isAfter(day, matcher.after)) return false;
  }
  if ("from" in matcher && matcher.from) {
    matchedBound = true;
    if (!isAfterOrSame(day, matcher.from)) return false;
  }
  if ("to" in matcher && matcher.to) {
    matchedBound = true;
    if (!isBeforeOrSame(day, matcher.to)) return false;
  }
  return matchedBound;
}

export interface MonthOption {
  /** 0–11 的月份索引字符串（直接给 Select 当 value） */
  value: string;
  /** 已按 locale 格式化过的月份名 */
  label: string;
}

/**
 * 生成某一年里可选的月份下拉项：落在 `min` / `max` 之外的月份被过滤掉。
 * 传入的 `format` 用于本地化月份名（调用方注入，避免这里依赖 Intl 配置）。
 */
export function buildMonthOptions(
  year: number,
  bounds: DateBounds,
  format: (monthIndex: number) => string,
): MonthOption[] {
  const { min, max } = bounds;
  return Array.from({ length: 12 }, (_, index) => index)
    .filter((index) => {
      const beforeMin =
        !!min &&
        (year < min.getFullYear() ||
          (year === min.getFullYear() && index < min.getMonth()));
      const afterMax =
        !!max &&
        (year > max.getFullYear() ||
          (year === max.getFullYear() && index > max.getMonth()));
      return !beforeMin && !afterMax;
    })
    .map((index) => ({ value: String(index), label: format(index) }));
}

/**
 * 生成年份下拉项：有 `min` / `max` 时夹到其年份，否则以前后 100 年为范围。
 * 单边边界超出 span 时向该侧扩展，避免下拉为空；`max < min` 返回空数组。
 * 起止年份需一起推导才能保证 start <= end，故不拆成两个独立函数。
 */
export function buildYearOptions(
  bounds: DateBounds,
  currentYear: number,
  span = 100,
): number[] {
  const minYear = bounds.min?.getFullYear();
  const maxYear = bounds.max?.getFullYear();
  let startYear = currentYear - span;
  let endYear = currentYear + span;
  if (minYear !== undefined) {
    startYear = minYear;
    if (maxYear === undefined) endYear = Math.max(endYear, minYear + span);
  }
  if (maxYear !== undefined) {
    endYear = maxYear;
    if (minYear === undefined) startYear = Math.min(startYear, maxYear - span);
  }
  if (startYear > endYear) return [];
  return Array.from(
    { length: endYear - startYear + 1 },
    (_, i) => startYear + i,
  );
}

/** 把月份夹到 min / max 所在月份区间内，保证翻页/下拉不会落到整月越界的死月。 */
export function clampMonth(month: Date, bounds: DateBounds): Date {
  const normalized = startOfMonth(month);
  const { min, max } = bounds;
  if (min) {
    const minMonth = startOfMonth(min);
    if (normalized.getTime() < minMonth.getTime()) return minMonth;
  }
  if (max) {
    const maxMonth = startOfMonth(max);
    if (normalized.getTime() > maxMonth.getTime()) return maxMonth;
  }
  return normalized;
}

/** 是否还能往前翻月（`min` 已到达或超过当前月时不能） */
export function canMovePrev(
  currentMonth: Date,
  min: Date | undefined,
): boolean {
  if (!min) return true;
  const current = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1,
  );
  const floor = new Date(min.getFullYear(), min.getMonth(), 1);
  return current.getTime() > floor.getTime();
}

/** 是否还能往后翻月（`max` 已到达或早于当前月时不能） */
export function canMoveNext(
  currentMonth: Date,
  max: Date | undefined,
): boolean {
  if (!max) return true;
  const current = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1,
  );
  const ceiling = new Date(max.getFullYear(), max.getMonth(), 1);
  return current.getTime() < ceiling.getTime();
}

/**
 * 把一段连续的日期切成「周列表」（每 7 天一组，最后不足 7 天也保留）。
 */
export function chunkIntoWeeks(days: Date[]): Date[][] {
  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return weeks;
}
