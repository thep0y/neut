import { For, Show, createMemo, type Accessor } from "solid-js";
import { ChevronLeft, ChevronRight } from "@lucide/solid";
import buttonVariants from "~/components/button/Button.styles";
import type { ButtonVariant } from "~/components/button/Button.types";
import { cn } from "~/utils";
import type { MonthOption } from "./Calendar.options";
import { chunkIntoWeeks, isDayDisabled } from "./Calendar.options";
import type {
  CalendarClassNames,
  CalendarMode,
  CalendarSelected,
} from "./Calendar.types";
import { CalendarDay } from "./CalendarDay";
import { useCalendarFocus } from "./useCalendarFocus";
import { CalendarMonthCaption } from "./CalendarMonthCaption";
import type { CalendarDayMatcher } from "./Calendar.types";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfWeek,
  formatISODate,
  formatMonthYear,
  formatWeekday,
  getISOWeekNumber,
  isSameDay,
  startOfMonth,
  startOfWeek,
} from "./Calendar.utils";

interface CalendarMonthProps {
  /** 当前展示月份；用访问器传入，翻月时实例保持挂载（单元格按 ISO 日期复用） */
  monthDate: Accessor<Date>;
  /** 是否还能往前/往后翻月（由 Calendar 按 min/max 判定） */
  canPrev: boolean;
  canNext: boolean;
  /** 多月视图只由第一个月渲染一组导航按钮 */
  showNavigation?: boolean;
  onMoveMonth: (delta: number) => void;
  /** 缺省按 label（文本标题）处理 */
  captionLayout?: "label" | "dropdown";
  localeCode?: string;
  /** 某一年份下可选的月份 */
  monthOptions: (year: number) => MonthOption[];
  yearOptions: number[];
  onSelectMonth: (next: Date) => void;
  showWeekNumber?: boolean;
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  mode: CalendarMode;
  selected: CalendarSelected;
  showOutsideDays: boolean;
  previousMonthLabel?: string;
  nextMonthLabel?: string;
  today?: Date;
  buttonVariant?: ButtonVariant;
  disabled?: boolean | CalendarDayMatcher | CalendarDayMatcher[];
  min?: Date;
  max?: Date;
  onSelectDay: (day: Date) => void;
  slotClass: (key: keyof CalendarClassNames) => string;
  /** 根节点方向；auto 时由焦点引擎读实际计算方向 */
  dir?: "ltr" | "rtl" | "auto";
  /** 多月视图的可见月份范围；单月/独立使用时回退到本栏 monthDate */
  visibleFrom?: Accessor<Date>;
  visibleTo?: Accessor<Date>;
}

/**
 * 一个月份的视图：翻月导航 + 标题（文本或下拉）+ 网格。
 *
 * 网格日期区间、周切分与星期表头都由纯函数算出来，本组件不持有跨月状态；
 * 每一格交给 `CalendarDay`，标题交给 `CalendarMonthCaption`。
 */
export function CalendarMonth(props: CalendarMonthProps) {
  // 网格区间与周切分只依赖 monthDate / weekStartsOn，做一次记忆化即可
  const gridStart = createMemo(() =>
    startOfWeek(startOfMonth(props.monthDate()), props.weekStartsOn),
  );
  // 不在组件创建时快照“今天”；由 CalendarDay 在渲染时读取，跨午夜后能刷新。
  const days = createMemo(() =>
    eachDayOfInterval(
      gridStart(),
      endOfWeek(
        addDays(addMonths(props.monthDate(), 1), -1),
        props.weekStartsOn,
      ),
    ),
  );
  // 翻月时 Date 对象全是新的，直接交给 <For> 会重建 42 个格子并丢焦点。
  // 以 ISO 日期为 key 缓存日期格与整周数组，跨月重叠的周复用同一批 DOM。
  interface DayCell {
    day: Date;
    key: string;
  }
  const weekCells = new Map<string, DayCell[]>();
  const weeks = createMemo(() =>
    chunkIntoWeeks(days()).map((week) => {
      const key = formatISODate(week[0]!);
      const cached = weekCells.get(key);
      if (
        cached &&
        cached.length === week.length &&
        cached.every((cell, index) => cell.key === formatISODate(week[index]!))
      ) {
        return cached;
      }
      const cells = week.map((day) => ({
        day,
        key: formatISODate(day),
      }));
      weekCells.set(key, cells);
      return cells;
    }),
  );
  const weekdayLabels = createMemo(() =>
    Array.from({ length: 7 }, (_, index) =>
      formatWeekday(addDays(gridStart(), index), props.localeCode),
    ),
  );

  const selectedAnchor = (): Date | undefined => {
    const selected = props.selected;
    if (selected instanceof Date) return selected;
    if (Array.isArray(selected)) return selected[0];
    if (selected && "from" in selected) return selected.from;
    return undefined;
  };
  const isDisabled = (date: Date) =>
    isDayDisabled(date, {
      disabled: props.disabled,
      min: props.min,
      max: props.max,
    });
  const focus = useCalendarFocus({
    monthDate: props.monthDate,
    weekStartsOn: props.weekStartsOn,
    isDisabled,
    onMoveMonth: props.onMoveMonth,
    seed: selectedAnchor,
    dir: () => props.dir,
    visibleFrom: () => props.visibleFrom?.() ?? props.monthDate(),
    visibleTo: () => props.visibleTo?.() ?? props.monthDate(),
  });
  const isInMonth = (day: Date) =>
    day.getFullYear() === props.monthDate().getFullYear() &&
    day.getMonth() === props.monthDate().getMonth();
  // showOutsideDays=false 时外部日期不可聚焦/不可选，因此不能成为 tab stop。
  const isTabStopCandidate = (day: Date) =>
    (props.showOutsideDays || isInMonth(day)) && !isDisabled(day);

  // 网格只保留一个 tab stop；焦点日期被禁用/不在当前网格时回退到第一个可用日期。
  const tabStopDay = createMemo(() => {
    const focused = focus.focusedDay();
    const inGrid = days().find(
      (day) => isSameDay(day, focused) && isTabStopCandidate(day),
    );
    // 网格永远包含当前月的日期，所以 find(isInMonth) 一定有值。
    return inGrid ?? days().find(isTabStopCandidate) ?? days().find(isInMonth)!;
  });

  return (
    <div class={props.slotClass("month")}>
      <Show when={props.showNavigation ?? true}>
        <div class={props.slotClass("nav")}>
          <button
            type="button"
            disabled={!props.canPrev}
            aria-label={props.previousMonthLabel ?? "Previous month"}
            onClick={() => props.onMoveMonth(-1)}
            class={cn(
              buttonVariants({ variant: props.buttonVariant }),
              props.slotClass("button_previous"),
            )}
          >
            <ChevronLeft class="size-4 rtl:rotate-180" />
          </button>
          <button
            type="button"
            disabled={!props.canNext}
            aria-label={props.nextMonthLabel ?? "Next month"}
            onClick={() => props.onMoveMonth(1)}
            class={cn(
              buttonVariants({ variant: props.buttonVariant }),
              props.slotClass("button_next"),
            )}
          >
            <ChevronRight class="size-4 rtl:rotate-180" />
          </button>
        </div>
      </Show>

      <CalendarMonthCaption
        monthDate={props.monthDate}
        captionLayout={props.captionLayout}
        localeCode={props.localeCode}
        monthOptions={props.monthOptions(props.monthDate().getFullYear())}
        yearOptions={props.yearOptions}
        onSelectMonth={props.onSelectMonth}
        slotClass={props.slotClass}
      />

      <div
        ref={focus.setGrid}
        role="grid"
        aria-label={formatMonthYear(props.monthDate(), props.localeCode)}
        class={props.slotClass("month_grid")}
        onKeyDown={focus.handleKeyDown}
      >
        <div role="row" class={props.slotClass("weekdays")}>
          <Show when={props.showWeekNumber}>
            <div
              role="columnheader"
              class={props.slotClass("week_number_header")}
            />
          </Show>
          <For each={weekdayLabels()}>
            {(label) => (
              <div role="columnheader" class={props.slotClass("weekday")}>
                {label}
              </div>
            )}
          </For>
        </div>

        <For each={weeks()}>
          {(week) => (
            <div role="row" class={props.slotClass("week")}>
              <Show when={props.showWeekNumber}>
                <div role="rowheader" class={props.slotClass("week_number")}>
                  {getISOWeekNumber(week[0]!.day)}
                </div>
              </Show>
              <For each={week}>
                {(cell) => (
                  <CalendarDay
                    day={cell.day}
                    monthDate={props.monthDate()}
                    focused={isSameDay(cell.day, tabStopDay())}
                    onFocusDay={() => focus.setFocusedDay(cell.day)}
                    mode={props.mode}
                    selected={props.selected}
                    showOutsideDays={props.showOutsideDays}
                    buttonVariant={props.buttonVariant}
                    localeCode={props.localeCode}
                    disabled={props.disabled}
                    min={props.min}
                    max={props.max}
                    today={props.today}
                    slotClass={props.slotClass}
                    onSelect={props.onSelectDay}
                  />
                )}
              </For>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
