# Calendar

日历组件，支持单选、多选与范围选择。没有引入 `react-day-picker`，而是自研渲染与键盘逻辑。

```tsx
import { Calendar } from "@neut/ui";
import { createSignal } from "solid-js";

const [date, setDate] = createSignal<Date | undefined>(new Date());

<Calendar mode="single" selected={date()} onSelect={(next) => setDate(next as Date | undefined)} />;

<Calendar mode="range" defaultSelected={{ from: new Date(), to: undefined }} />;
```

## Props

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `mode` | `"single" \| "multiple" \| "range"` | `"single"` | 选择模式 |
| `selected` / `defaultSelected` | `Date \| Date[] \| DateRange \| null \| undefined` | — | 受控/非受控值；`selected={null}` 表示受控空值（不会回退到内部选择） |
| `onSelect` | `(selected) => void` | — | 选择变化 |
| `month` / `defaultMonth` | `Date` | — | 受控/非受控展示月份 |
| `onMonthChange` | `(month: Date) => void` | — | 月份变化 |
| `numberOfMonths` | `number` | `1` | 并排月数 |
| `showOutsideDays` | `boolean` | `true` | 显示上/下月日期 |
| `showWeekNumber` | `boolean` | `false` | 周数列 |
| `weekStartsOn` | `0…6` | `0` | 一周起始（0 = 周日） |
| `captionLayout` | `"label" \| "dropdown"` | `"label"` | 标题或月份/年份下拉 |
| `locale` | `string \| { code? }` | — | Intl locale |
| `min` / `max` | `Date` | — | 可选范围 |
| `disabled` | `boolean \| CalendarDayMatcher \| CalendarDayMatcher[]` | — | 禁用日期或匹配器（Date / 函数 / 区间 / before+after / dayOfWeek） |
| `buttonVariant` | `ButtonVariant` | — | 导航按钮样式 |
| `classNames` | `Partial<CalendarClassNames>` | — | 局部类名覆盖 |
| `previousMonthLabel` / `nextMonthLabel` | `string` | — | 上/下月按钮的可访问名；缺省英文 |
| `today` | `Date` | — | “今天”的参考日期 |

`CalendarClassNames` 的键与 shadcn/react-day-picker 对齐：`root`、`months`、`month`、`nav`、
`button_previous`、`button_next`、`month_caption`、`dropdowns`、`dropdown_root`、`dropdown`、
`caption_label`、`month_grid`、`weekdays`、`weekday`、`week`、`week_number_header`、`week_number`、
`day`、`outside`、`disabled`、`hidden`、`today`、`range_start`、`range_middle`、`range_end`。

## 无障碍与状态

- 日程网格使用 `role="grid"`，日期按钮通过 roving tabindex 保持唯一 Tab 停靠点；方向键移动日期、
  `Home`/`End` 到一周首尾、`PageUp`/`PageDown` 翻月（月末自动夹到目标月最后一天），`Enter`/`Space` 选择。
- 当前月份由导航按钮或月份/年份下拉切换；默认导航标签是 `Previous/Next month`，可传
  `previousMonthLabel` / `nextMonthLabel` 本地化。显示周数时周数格使用 `role="rowheader"`。
- 范围选择的中间态通过 `data-range-start` / `data-range-middle` / `data-range-end` 表达。
- 今天、禁用、非本月日期通过 `classNames.today` / `classNames.disabled` / `classNames.outside`
  加类名；禁用日期同时有原生 `disabled` 与 `aria-disabled`。

## 与 DatePicker 的关系

[DatePicker](./../components.md) 是 `Popover + Calendar + Button` 的组合；需要独立日历（例如内嵌面板）时直接用 `Calendar`。
