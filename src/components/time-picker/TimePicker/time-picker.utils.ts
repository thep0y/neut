import type {
  TimePickerHourCycle,
  TimePickerMeridiem,
  TimePickerOptionMeta,
  TimePickerUnit,
  TimePickerUnitValue,
} from "./TimePicker.types";

/** 生成列选项所需的已解析配置 */
export interface TimePickerConfig {
  hourCycle: TimePickerHourCycle;
  showSeconds: boolean;
  hourStep: number;
  minuteStep: number;
  secondStep: number;
  locale?: string;
}

const UNIT_LABELS: Record<TimePickerUnit, string> = {
  hour: "Hour",
  minute: "Minute",
  second: "Second",
  meridiem: "AM/PM",
};

const displayNamesCache = new Map<string, Intl.DisplayNames | null>();

/** DisplayNames 构造较贵；按 locale 缓存，非法 locale 也缓存为 null。 */
function getDisplayNames(locale: string): Intl.DisplayNames | null {
  const cached = displayNamesCache.get(locale);
  if (cached !== undefined) return cached;
  try {
    const display = new Intl.DisplayNames(locale, { type: "dateTimeField" });
    displayNamesCache.set(locale, display);
    return display;
  } catch {
    displayNamesCache.set(locale, null);
    return null;
  }
}

/** 列的无障碍名称(也是 aria-label 的默认值)，locale 存在时走 Intl.DisplayNames。 */
export function getUnitLabel(unit: TimePickerUnit, locale?: string): string {
  const fallback = UNIT_LABELS[unit];
  if (!locale) return fallback;
  if (unit === "meridiem") return fallback;
  const display = getDisplayNames(locale);
  if (!display) return fallback;
  const label = display.of(unit);
  if (!label || label === unit) return fallback;
  // en 的 DisplayNames 返回小写 hour/minute/second；界面沿用首字母大写。
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

const PLACEHOLDERS: Record<string, string> = {
  en: "Pick a time",
  zh: "选择时间",
  ja: "時刻を選択",
  ko: "시간 선택",
  fr: "Choisir une heure",
  de: "Zeit auswählen",
  es: "Elegir una hora",
};

/** 默认占位符随 locale 变化；支持常见语言，其余回退英文。 */
export function getTimePickerPlaceholder(locale?: string): string {
  const language = locale?.toLowerCase().split(/[-_]/)[0] ?? "en";
  return PLACEHOLDERS[language] ?? PLACEHOLDERS.en!;
}

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** 闭区间 [start, end],步长至少为 1 */
function range(start: number, end: number, step: number): number[] {
  const result: number[] = [];
  const safeStep = Math.max(1, Math.floor(step));
  for (let value = start; value <= end; value += safeStep) {
    result.push(value);
  }
  return result;
}

export function getUnits(config: TimePickerConfig): TimePickerUnit[] {
  const units: TimePickerUnit[] = ["hour", "minute"];
  if (config.showSeconds) units.push("second");
  if (config.hourCycle === 12) units.push("meridiem");
  return units;
}

/**
 * AM/PM 文案走 Intl,避免硬编码英文;locale 缺失或取不到时回退 AM/PM。
 */
const meridiemFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getMeridiemFormatter(locale?: string): Intl.DateTimeFormat {
  const key = locale ?? "";
  const cached = meridiemFormatterCache.get(key);
  if (cached) return cached;

  // 未知但语法合法的 tag（如 "xx"）若直接交给 DateTimeFormat，规范允许它回落到
  // 运行环境的默认 locale（中文环境会得到“上午/下午”），导致同一输入随宿主语言
  // 变化；这里显式把 Intl 不支持的 locale 回退到 en-US，保证默认文案稳定为 AM/PM。
  // 语法非法的 tag 仍由 supportedLocalesOf 抛 RangeError，保持 Intl 的标准边界。
  const resolvedLocale =
    locale && Intl.DateTimeFormat.supportedLocalesOf(locale).length === 0
      ? "en-US"
      : locale;
  // DateTimeFormat 构造是主要成本（TimePicker 每键都会重算选项），
  // 按 locale 复用 formatter；formatToParts 仍每次取最新结果。
  const formatter = new Intl.DateTimeFormat(resolvedLocale, {
    hour: "numeric",
    hour12: true,
  });
  meridiemFormatterCache.set(key, formatter);
  return formatter;
}

export function getMeridiemLabels(locale?: string): { am: string; pm: string } {
  const formatter = getMeridiemFormatter(locale);
  const label = (hour: number): string | undefined =>
    formatter
      .formatToParts(new Date(2024, 0, 1, hour))
      .find((part) => part.type === "dayPeriod")?.value;

  return { am: label(9) ?? "AM", pm: label(21) ?? "PM" };
}

export function getUnitOptions(
  unit: TimePickerUnit,
  config: TimePickerConfig,
): TimePickerOptionMeta[] {
  switch (unit) {
    case "hour": {
      const hours = range(0, 23, config.hourStep);
      // 12 小时制从 24h 步进集合映射到 1..12 并去重排序，保证 12 点始终可选
      if (config.hourCycle === 12) {
        const displays = Array.from(
          new Set(hours.map((hour) => (hour % 12 === 0 ? 12 : hour % 12))),
        ).sort((a, b) => a - b);
        return displays.map((hour) => ({ value: hour, label: pad2(hour) }));
      }
      return hours.map((hour) => ({ value: hour, label: pad2(hour) }));
    }
    case "minute":
      return range(0, 59, config.minuteStep).map((minute) => ({
        value: minute,
        label: pad2(minute),
      }));
    case "second":
      return range(0, 59, config.secondStep).map((second) => ({
        value: second,
        label: pad2(second),
      }));
    case "meridiem": {
      const { am, pm } = getMeridiemLabels(config.locale);
      return [
        { value: "AM" as TimePickerMeridiem, label: am },
        { value: "PM" as TimePickerMeridiem, label: pm },
      ];
    }
  }
}

/** 读取当前值在某个单位列上的展示值 */
export function getUnitValue(
  date: Date | undefined,
  unit: TimePickerUnit,
  hourCycle: TimePickerHourCycle,
): TimePickerUnitValue | undefined {
  if (!date) return undefined;
  switch (unit) {
    case "hour": {
      const hours = date.getHours();
      if (hourCycle === 12) return hours % 12 === 0 ? 12 : hours % 12;
      return hours;
    }
    case "minute":
      return date.getMinutes();
    case "second":
      return date.getSeconds();
    case "meridiem":
      return date.getHours() < 12 ? "AM" : "PM";
  }
}

/** 把某个单位列的选择合并回 Date,其余字段保持不变 */
export function withUnit(
  date: Date,
  unit: TimePickerUnit,
  value: TimePickerUnitValue,
  hourCycle: TimePickerHourCycle,
): Date {
  const next = new Date(date.getTime());
  switch (unit) {
    case "hour": {
      const display = Number(value);
      if (hourCycle === 12) {
        const isPm = next.getHours() >= 12;
        next.setHours((display % 12) + (isPm ? 12 : 0));
      } else {
        next.setHours(display);
      }
      return next;
    }
    case "minute":
      next.setMinutes(Number(value));
      return next;
    case "second":
      next.setSeconds(Number(value));
      return next;
    case "meridiem": {
      const isPm = value === "PM";
      next.setHours((next.getHours() % 12) + (isPm ? 12 : 0));
      return next;
    }
  }
}

/** 触发器默认的时间格式化 */
export function formatTime(date: Date, config: TimePickerConfig): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  const secondsPart = config.showSeconds ? `:${pad2(seconds)}` : "";

  if (config.hourCycle === 12) {
    const { am, pm } = getMeridiemLabels(config.locale);
    const display = hours % 12 === 0 ? 12 : hours % 12;
    return `${display}:${pad2(minutes)}${secondsPart} ${hours < 12 ? am : pm}`;
  }

  return `${pad2(hours)}:${pad2(minutes)}${secondsPart}`;
}
