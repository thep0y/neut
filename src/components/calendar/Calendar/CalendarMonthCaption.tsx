import { For, Show, createMemo, type Accessor } from "solid-js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/select";
import { clsx } from "~/utils";
import type { MonthOption } from "./Calendar.options";
import type { CalendarClassNames } from "./Calendar.types";
import { formatMonthYear } from "./Calendar.utils";

export interface CalendarMonthCaptionProps {
  /** 当前展示月份；用访问器传入，翻月时选项实例保持复用 */
  monthDate: Accessor<Date>;
  /** 缺省按 label（文本标题）处理 */
  captionLayout?: "label" | "dropdown";
  localeCode?: string;
  /** 当前年份下可选的月份（已按 min/max 过滤并本地化） */
  monthOptions: MonthOption[];
  /** 可选年份 */
  yearOptions: number[];
  /** 选择新的展示月份（已按所选月份/年份算好具体日期） */
  onSelectMonth: (next: Date) => void;
  /** 按插槽 key 取最终类名（默认值 + 调用方覆盖） */
  slotClass: (key: keyof CalendarClassNames) => string;
}

/**
 * 月份标题：`captionLayout="label"` 时是一行文本，
 * `"dropdown"` 时换成"月 + 年"两个下拉。
 *
 * 下拉只负责"用户选了哪个值 → 对应的月份日期"，跨月状态仍由 Calendar 持有。
 *
 * 年份下拉默认前后 100 年（200+ 项）。选项只在打开时挂载（`deferItems`），
 * 并通过 `items` 提供 label 表，这样 `SelectValue` 在选项未挂载时也能显示
 * 正确的月份/年份文本；否则多个日历实例常驻上千个选项节点，开合时的测量
 * 与重排会造成明显卡顿。
 */
export function CalendarMonthCaption(props: CalendarMonthCaptionProps) {
  /** 月份选项：value 为 0-11，label 已按 locale 本地化 */
  const monthItems = createMemo(() =>
    props.monthOptions.map((option) => ({
      value: option.value,
      label: option.label,
    })),
  );

  /** 年份选项：value/label 都是年份数字的字符串形式 */
  const yearItems = createMemo(() =>
    props.yearOptions.map((year) => ({
      value: String(year),
      label: String(year),
    })),
  );

  return (
    <div class={props.slotClass("month_caption")}>
      <Show
        when={props.captionLayout === "dropdown"}
        fallback={
          <span class={props.slotClass("caption_label")}>
            {formatMonthYear(props.monthDate(), props.localeCode)}
          </span>
        }
      >
        <div class={props.slotClass("dropdowns")}>
          <Select
            value={String(props.monthDate().getMonth())}
            items={monthItems()}
            onValueChange={(value) => {
              props.onSelectMonth(
                new Date(props.monthDate().getFullYear(), Number(value), 1),
              );
            }}
          >
            <SelectTrigger
              variant="ghost"
              class={clsx(
                "h-(--cell-size) rounded-(--cell-radius) px-2 text-sm font-medium",
                props.slotClass("dropdown_root"),
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent deferItems class="max-h-56">
              <For each={monthItems()} keyed={(option) => option.value}>
                {(option) => (
                  <SelectItem value={option().value}>
                    {option().label}
                  </SelectItem>
                )}
              </For>
            </SelectContent>
          </Select>

          <Select
            value={String(props.monthDate().getFullYear())}
            items={yearItems()}
            onValueChange={(value) => {
              props.onSelectMonth(
                new Date(Number(value), props.monthDate().getMonth(), 1),
              );
            }}
          >
            <SelectTrigger
              variant="ghost"
              class={clsx(
                "h-(--cell-size) rounded-(--cell-radius) px-2 text-sm font-medium tabular-nums",
                props.slotClass("dropdown_root"),
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent deferItems class="max-h-56">
              <For each={yearItems()} keyed={(option) => option.value}>
                {(option) => (
                  <SelectItem value={option().value}>
                    {option().label}
                  </SelectItem>
                )}
              </For>
            </SelectContent>
          </Select>
        </div>
      </Show>
    </div>
  );
}
