import { For, createMemo, createSignal, omit, untrack } from "solid-js";
import { cn } from "~/utils";
import { CalendarMonth } from "./CalendarMonth";
import { calendarClassNames } from "./Calendar.styles";
import type {
  CalendarClassNames,
  CalendarMode,
  CalendarProps,
  CalendarSelected,
} from "./Calendar.types";
import {
  buildMonthOptions,
  buildYearOptions,
  clampMonth,
  canMoveNext,
  canMovePrev,
} from "./Calendar.options";
import { nextSelected } from "./Calendar.selection";
import { formatMonthLong } from "./Calendar.utils";
import {
  addMonths,
  resolveInitialMonth,
  resolveLocaleCode,
  startOfMonth,
} from "./Calendar.utils";
import type { JSX } from "@solidjs/web";

/**
 * 日历组件：react-day-picker 的 SolidJS 移植，覆盖 shadcn Base UI 版本
 * Calendar 中使用到的核心 props（mode/selected/onSelect/month/classNames 等）。
 * 支持 single、multiple、range 三种模式，以及 label/dropdown 两种标题布局。
 */
export function Calendar(props: CalendarProps): JSX.Element {
  // 调用方常把可选 prop 原样透传（显式 undefined）；Solid 2 的 merge 会把它
  // 当作覆盖默认值，因此默认值统一在下方用 ?? 归一，不放进 merge 默认对象。
  const merged = props;

  const rest = omit(
    merged,
    "mode",
    "selected",
    "defaultSelected",
    "onSelect",
    "month",
    "defaultMonth",
    "onMonthChange",
    "numberOfMonths",
    "showOutsideDays",
    "showWeekNumber",
    "weekStartsOn",
    "captionLayout",
    "locale",
    "buttonVariant",
    "classNames",
    "disabled",
    "min",
    "max",
    "class",
    "style",
    "dir",
    "today",
    "previousMonthLabel",
    "nextMonthLabel",
  );

  const mode = (): CalendarMode => merged.mode ?? "single";
  const numberOfMonths = (): number => merged.numberOfMonths ?? 1;
  const showOutsideDays = (): boolean => merged.showOutsideDays ?? true;
  const captionLayout = (): "label" | "dropdown" =>
    merged.captionLayout ?? "label";
  const buttonVariant = (): CalendarProps["buttonVariant"] =>
    merged.buttonVariant ?? "ghost";
  const weekStartsOn = (): 0 | 1 | 2 | 3 | 4 | 5 | 6 =>
    merged.weekStartsOn ?? 0;

  // defaultSelected 只读一次作为初始值：untrack 声明一次性快照，
  // setter 覆盖成用户本地编辑值，父级后续改 default 不覆盖本地选中。
  const [internalSelected, setInternalSelected] =
    createSignal<CalendarSelected>(untrack(() => props.defaultSelected));
  const selected = createMemo(() =>
    merged.selected !== undefined ? merged.selected : internalSelected(),
  );

  const commitSelected = (next: CalendarSelected) => {
    if (merged.selected === undefined) setInternalSelected(next);
    merged.onSelect?.(next);
  };

  // 首屏月份只读一次：month 受控时由 currentMonth 接管，非受控时由 setMonth
  // 覆盖内部值。defaultMonth/selected 只用于初始化展示月份，之后父级改 default
  // 不覆盖用户翻月结果；用 untrack 声明一次性快照，避免 STRICT_READ_UNTRACKED。
  const [internalMonth, setInternalMonth] = createSignal<Date>(
    untrack(() => startOfMonth(resolveInitialMonth(props))),
  );
  const currentMonth = createMemo(() =>
    startOfMonth(merged.month ?? internalMonth()),
  );

  const setMonth = (next: Date) => {
    const value = clampMonth(next, { min: merged.min, max: merged.max });
    if (merged.month === undefined) setInternalMonth(value);
    merged.onMonthChange?.(value);
  };

  const moveMonth = (delta: number) =>
    setMonth(addMonths(currentMonth(), delta));

  const canPrev = () => canMovePrev(currentMonth(), merged.min);

  // 多月视图的“下个月”要按最后一个月判断，否则最后一个月已到 max
  // 仍可点击，翻页后出现整月越界的死月。
  const canNext = () =>
    canMoveNext(addMonths(currentMonth(), numberOfMonths() - 1), merged.max);

  // 槽位对象只在 numberOfMonths 变化时重建：翻月时 <For> 的键不变，
  // CalendarMonth 实例保持挂载，月/年下拉与选项不必重建
  // （重建 200+ 个年份选项会造成明显卡顿）。月份本身通过访问器传入。
  const monthSlots = createMemo(() => {
    const count = Math.max(1, numberOfMonths());
    return Array.from({ length: count }, (_, i) => ({ index: i }));
  });

  const localeCode = createMemo(() => resolveLocaleCode(merged.locale));

  /** 月份下拉项：按 locale 格式化月份名 */
  const monthOptions = (year: number) =>
    buildMonthOptions(year, { min: merged.min, max: merged.max }, (index) =>
      formatMonthLong(new Date(2024, index, 1), localeCode()),
    );

  const yearOptions = createMemo(() =>
    buildYearOptions(
      { min: merged.min, max: merged.max },
      new Date().getFullYear(),
    ),
  );

  const slotClass = (key: keyof CalendarClassNames) =>
    cn(calendarClassNames[key], merged.classNames?.[key]);

  // 禁用判定由 CalendarDay 负责（它同时决定按钮 disabled 与点击是否生效），
  // 这里不再重复守卫：唯一调用方只会在可选的日期上回调。
  const selectDay = (day: Date) => {
    commitSelected(nextSelected(mode(), selected(), day));
  };

  return (
    <div
      data-slot="calendar"
      class={[cn(slotClass("root"), merged.class)]}
      style={merged.style}
      dir={merged.dir}
      {...rest}
    >
      <div class={slotClass("months")}>
        <For each={monthSlots()}>
          {(slot) => (
            <CalendarMonth
              monthDate={() => addMonths(currentMonth(), slot.index)}
              canPrev={canPrev()}
              canNext={canNext()}
              showNavigation={slot.index === 0}
              onMoveMonth={moveMonth}
              captionLayout={captionLayout()}
              localeCode={localeCode()}
              monthOptions={monthOptions}
              yearOptions={yearOptions()}
              onSelectMonth={setMonth}
              showWeekNumber={merged.showWeekNumber}
              weekStartsOn={weekStartsOn()}
              mode={mode()}
              selected={selected()}
              showOutsideDays={showOutsideDays()}
              dir={merged.dir}
              buttonVariant={buttonVariant()}
              visibleFrom={() => currentMonth()}
              visibleTo={() =>
                addMonths(currentMonth(), monthSlots().length - 1)
              }
              disabled={merged.disabled}
              min={merged.min}
              max={merged.max}
              previousMonthLabel={merged.previousMonthLabel}
              nextMonthLabel={merged.nextMonthLabel}
              today={merged.today}
              onSelectDay={selectDay}
              slotClass={slotClass}
            />
          )}
        </For>
      </div>
    </div>
  );
}

export { calendarClassNames } from "./Calendar.styles";
