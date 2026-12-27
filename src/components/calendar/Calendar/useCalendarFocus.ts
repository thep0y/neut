import { createEffect, createSignal, onFlush, type Accessor } from "solid-js";
import {
  addDays,
  endOfWeek,
  formatISODate,
  startOfMonth,
  startOfWeek,
} from "./Calendar.utils";

/** 翻月时保留日号（addMonths 是“月初”辅助函数，不适合键盘 PageUp/PageDown）。 */
function shiftMonth(date: Date, delta: number): Date {
  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + delta + 1,
    0,
  ).getDate();
  return new Date(
    date.getFullYear(),
    date.getMonth() + delta,
    Math.min(date.getDate(), lastDay),
  );
}

type WeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface UseCalendarFocusOptions {
  monthDate: Accessor<Date>;
  weekStartsOn: WeekStartsOn;
  /** 禁用判定；键盘移动不会落到禁用日期 */
  isDisabled: (date: Date) => boolean;
  onMoveMonth: (delta: number) => void;
  /** 初始焦点锚点（选中日期）；不在当前月时回退到月初 */
  seed?: () => Date | undefined;
  /** 根节点方向；auto 时读取网格实际计算方向 */
  dir?: Accessor<"ltr" | "rtl" | "auto" | undefined>;
  /** 当前视图可见的首个展示月份 */
  visibleFrom: Accessor<Date>;
  /** 当前视图可见的最后一个展示月份 */
  visibleTo: Accessor<Date>;
}

/**
 * 日历网格的 roving focus 与键盘导航。
 *
 * 网格只保留一个 tab stop；方向键/Home/End/PageUp/PageDown 移动“焦点日期”，
 * 需要跨月时先通知父级翻月，再在 DOM 更新后把焦点落到目标按钮。
 * 放在独立 hook 里是为了让 CalendarMonth 只负责渲染与 ARIA 结构。
 */
export function useCalendarFocus(options: UseCalendarFocusOptions) {
  const resolveSeed = () => {
    const anchor = options.seed?.();
    const month = startOfMonth(options.monthDate());
    if (!anchor) return month;
    return anchor.getFullYear() === month.getFullYear() &&
      anchor.getMonth() === month.getMonth()
      ? anchor
      : month;
  };
  const [focusedDay, setFocusedDay] = createSignal<Date>(() => resolveSeed());
  const [grid, setGrid] = createSignal<HTMLElement>();
  let pending: Date | undefined;

  /** dir 可能是 auto：以网格的实际计算方向为准，键盘左右才与视觉一致。 */
  const isRtl = () => {
    const dir = options.dir?.();
    if (dir === "rtl") return true;
    if (dir === "ltr") return false;
    const el = grid();
    return !!el && getComputedStyle(el).direction === "rtl";
  };

  const focusDate = (date: Date) => {
    // 等本轮 DOM/write 提交后再聚焦，避免跨月时目标按钮还没挂载。
    onFlush(() => {
      const root = grid()?.closest("[data-slot=calendar]") ?? grid();
      root
        ?.querySelector<HTMLElement>(
          `button[data-date="${formatISODate(date)}"]:not([data-outside="true"])`,
        )
        ?.focus();
    });
  };

  const moveFocus = (date: Date) => {
    if (options.isDisabled(date)) return;
    pending = undefined;
    setFocusedDay(date);
    focusDate(date);
  };

  const moveAcrossMonth = (date: Date) => {
    if (options.isDisabled(date)) return;
    const targetMonth = startOfMonth(date);
    const visibleFrom = startOfMonth(options.visibleFrom());
    const visibleTo = startOfMonth(options.visibleTo());
    if (
      targetMonth.getTime() >= visibleFrom.getTime() &&
      targetMonth.getTime() <= visibleTo.getTime()
    ) {
      moveFocus(date);
      return;
    }
    pending = date;
    const delta =
      (date.getFullYear() - options.monthDate().getFullYear()) * 12 +
      (date.getMonth() - options.monthDate().getMonth());
    options.onMoveMonth(delta);
  };

  // 翻月后 DOM 已重建：把焦点落到 pending 日期（跨月键盘移动）。
  createEffect(
    () => options.monthDate(),
    () => {
      const target = pending;
      if (!target) return;
      pending = undefined;
      setFocusedDay(target);
      focusDate(target);
    },
  );

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented) return;
    const current = focusedDay();
    let target: Date | undefined;

    switch (event.key) {
      case "ArrowLeft":
        target = addDays(current, isRtl() ? 1 : -1);
        break;
      case "ArrowRight":
        target = addDays(current, isRtl() ? -1 : 1);
        break;
      case "ArrowUp":
        target = addDays(current, -7);
        break;
      case "ArrowDown":
        target = addDays(current, 7);
        break;
      case "Home":
        target = startOfWeek(current, options.weekStartsOn);
        break;
      case "End":
        target = endOfWeek(current, options.weekStartsOn);
        break;
      case "PageUp":
        target = shiftMonth(current, -1);
        break;
      case "PageDown":
        target = shiftMonth(current, 1);
        break;
      default:
        return;
    }

    event.preventDefault();
    const sameMonth =
      target.getFullYear() === options.monthDate().getFullYear() &&
      target.getMonth() === options.monthDate().getMonth();
    if (sameMonth) moveFocus(target);
    else moveAcrossMonth(target);
  };

  return {
    focusedDay,
    setFocusedDay,
    setGrid,
    handleKeyDown,
  };
}
