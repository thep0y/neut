import { describe, expect, it } from "vitest";
import {
  buildMonthOptions,
  buildYearOptions,
  clampMonth,
  canMoveNext,
  canMovePrev,
  chunkIntoWeeks,
  isDayDisabled,
} from "~/components/calendar/Calendar/Calendar.options";
import { flush } from "solid-js";

const D = (day: number, month = 5, year = 2024) => new Date(year, month, day);
/** 月份格式化 stub，便于断言 value → label 的映射 */
const label = (index: number) => `M${index}`;

describe("isDayDisabled", () => {
  it("disabled=true 时所有日期都禁用", () => {
    flush();
    expect(isDayDisabled(D(10), { disabled: true })).toBe(true);
  });

  it("disabled 是函数时按函数结果决定", () => {
    const disabled = (day: Date) => day.getDate() === 10;

    flush();

    expect(isDayDisabled(D(10), { disabled })).toBe(true);
    flush();
    expect(isDayDisabled(D(11), { disabled })).toBe(false);
  });

  it("早于 min 的日期被禁用", () => {
    flush();
    expect(isDayDisabled(D(9), { min: D(10) })).toBe(true);
  });

  it("等于 min 的日期可选", () => {
    flush();
    expect(isDayDisabled(D(10), { min: D(10) })).toBe(false);
  });

  it("晚于 max 的日期被禁用", () => {
    flush();
    expect(isDayDisabled(D(21), { max: D(20) })).toBe(true);
  });

  it("等于 max 的日期可选", () => {
    flush();
    expect(isDayDisabled(D(20), { max: D(20) })).toBe(false);
  });

  it("在 min / max 之间时可选", () => {
    flush();
    expect(isDayDisabled(D(15), { min: D(10), max: D(20) })).toBe(false);
  });

  it("disabled 函数不能绕过 min/max 边界", () => {
    flush();
    expect(isDayDisabled(D(9), { min: D(10), disabled: () => false })).toBe(
      true,
    );
    flush();
    expect(isDayDisabled(D(21), { max: D(20), disabled: () => false })).toBe(
      true,
    );
    flush();
    expect(isDayDisabled(D(11), { min: D(10), disabled: () => true })).toBe(
      true,
    );
  });

  it("没有任何限制时可选", () => {
    flush();
    expect(isDayDisabled(D(15), {})).toBe(false);
  });

  it("disabled=true 优先于 min / max（即使日期在范围内）", () => {
    flush();
    expect(
      isDayDisabled(D(15), { disabled: true, min: D(10), max: D(20) }),
    ).toBe(true);
  });

  it("disabled 函数优先于 min / max", () => {
    flush();
    expect(
      isDayDisabled(D(15), {
        disabled: () => true,
        min: D(10),
        max: D(20),
      }),
    ).toBe(true);
  });

  it("忽略时间部分（同一天不同时刻结果一致）", () => {
    flush();
    expect(isDayDisabled(new Date(2024, 5, 9, 23, 59), { min: D(10) })).toBe(
      true,
    );
  });
});

describe("buildMonthOptions", () => {
  it("没有 min / max 时返回全部 12 个月", () => {
    const options = buildMonthOptions(2024, {}, label);

    flush();

    expect(options).toHaveLength(12);
    flush();
    expect(options[0]).toEqual({ value: "0", label: "M0" });
    flush();
    expect(options[11]).toEqual({ value: "11", label: "M11" });
  });

  it("min 所在年份里过滤掉早于 min 月份的项", () => {
    const options = buildMonthOptions(2024, { min: D(1, 5) }, label);

    flush();

    expect(options[0].value).toBe("5");
    flush();
    expect(options).toHaveLength(7);
  });

  it("min 晚于该年份时全部过滤掉", () => {
    const options = buildMonthOptions(2023, { min: D(1, 5, 2024) }, label);

    flush();

    expect(options).toEqual([]);
  });

  it("max 所在年份里过滤掉晚于 max 月份的项", () => {
    const options = buildMonthOptions(2024, { max: D(1, 2) }, label);

    flush();

    expect(options.map((o) => o.value)).toEqual(["0", "1", "2"]);
  });

  it("max 早于该年份时全部过滤掉", () => {
    const options = buildMonthOptions(2025, { max: D(1, 2, 2024) }, label);

    flush();

    expect(options).toEqual([]);
  });

  it("min / max 同处一年时只保留区间内的月份", () => {
    const options = buildMonthOptions(
      2024,
      { min: D(1, 2), max: D(1, 5) },
      label,
    );

    flush();

    expect(options.map((o) => o.value)).toEqual(["2", "3", "4", "5"]);
  });

  it("value 是月份索引的字符串（可直接喂给 Select）", () => {
    const options = buildMonthOptions(2024, {}, label);

    flush();

    expect(options.every((o) => typeof o.value === "string")).toBe(true);
    flush();
    expect(options[3].value).toBe("3");
  });
});

describe("buildYearOptions", () => {
  it("没有 min / max 时以前后 100 年为范围", () => {
    const years = buildYearOptions({}, 2024);

    flush();

    expect(years[0]).toBe(1924);
    flush();
    expect(years.at(-1)).toBe(2124);
    flush();
    expect(years).toHaveLength(201);
  });

  it("自定义 span", () => {
    const years = buildYearOptions({}, 2024, 2);

    flush();

    expect(years).toEqual([2022, 2023, 2024, 2025, 2026]);
  });

  it("有 min / max 时夹到其年份", () => {
    const years = buildYearOptions(
      { min: D(1, 0, 2020), max: D(1, 0, 2022) },
      2024,
    );

    flush();

    expect(years).toEqual([2020, 2021, 2022]);
  });

  it("只有 min 时终点仍用 currentYear + span", () => {
    const years = buildYearOptions({ min: D(1, 0, 2023) }, 2024, 1);

    flush();

    expect(years).toEqual([2023, 2024, 2025]);
  });

  it("只有 max 时起点仍用 currentYear - span", () => {
    const years = buildYearOptions({ max: D(1, 0, 2025) }, 2024, 1);

    flush();

    expect(years).toEqual([2023, 2024, 2025]);
  });

  it("max < min 时返回空数组（不产生负长度）", () => {
    flush();
    expect(
      buildYearOptions({ min: D(1, 0, 2030), max: D(1, 0, 2020) }, 2024),
    ).toEqual([]);
  });

  it("只有远期 min 时仍包含 min 所在年份并向后扩展 span", () => {
    const years = buildYearOptions({ min: new Date(2200, 0, 1) }, 2024, 100);
    expect(years[0]).toBe(2200);
    expect(years.at(-1)).toBe(2300);
  });

  it("只有远期 max 时仍包含 max 所在年份并向前扩展 span", () => {
    const years = buildYearOptions({ max: new Date(1800, 0, 1) }, 2024, 100);
    expect(years[0]).toBe(1700);
    expect(years.at(-1)).toBe(1800);
  });
});

describe("clampMonth", () => {
  it("无 min / max 时只归一到月初", () => {
    expect(clampMonth(new Date(2024, 5, 18), {})).toEqual(new Date(2024, 5, 1));
  });

  it("早于 min 所在月时夹到 min 月", () => {
    expect(
      clampMonth(new Date(2024, 2, 10), { min: new Date(2024, 5, 15) }),
    ).toEqual(new Date(2024, 5, 1));
  });

  it("晚于 max 所在月时夹到 max 月", () => {
    expect(
      clampMonth(new Date(2025, 5, 1), { max: new Date(2025, 1, 10) }),
    ).toEqual(new Date(2025, 1, 1));
  });

  it("在边界内时保留目标月份", () => {
    expect(
      clampMonth(new Date(2024, 7, 20), {
        min: new Date(2024, 5, 15),
        max: new Date(2025, 1, 10),
      }),
    ).toEqual(new Date(2024, 7, 1));
  });
});

describe("canMovePrev", () => {
  it("没有 min 时始终可以往前翻", () => {
    flush();
    expect(canMovePrev(D(1), undefined)).toBe(true);
  });

  it("当前月晚于 min 所在月时可以往前翻", () => {
    flush();
    expect(canMovePrev(D(1, 5), D(1, 3))).toBe(true);
  });

  it("当前月等于 min 所在月时不能往前翻", () => {
    flush();
    expect(canMovePrev(D(1, 5), D(15, 5))).toBe(false);
  });

  it("当前月早于 min 所在月时不能往前翻", () => {
    flush();
    expect(canMovePrev(D(1, 3), D(1, 5))).toBe(false);
  });

  it("跨年比较（当前年晚于 min 年）", () => {
    flush();
    expect(canMovePrev(D(1, 0, 2025), D(1, 11, 2024))).toBe(true);
  });

  it("跨年比较（当前年早于 min 年）", () => {
    flush();
    expect(canMovePrev(D(1, 11, 2023), D(1, 0, 2024))).toBe(false);
  });

  it("忽略传入日期的『日』部分（只比到月）", () => {
    flush();
    expect(canMovePrev(D(28, 5), D(1, 5))).toBe(false);
    flush();
    expect(canMovePrev(D(1, 4), D(30, 5))).toBe(false);
  });
});

describe("canMoveNext", () => {
  it("没有 max 时始终可以往后翻", () => {
    flush();
    expect(canMoveNext(D(1), undefined)).toBe(true);
  });

  it("当前月早于 max 所在月时可以往后翻", () => {
    flush();
    expect(canMoveNext(D(1, 3), D(1, 5))).toBe(true);
  });

  it("当前月等于 max 所在月时不能往后翻", () => {
    flush();
    expect(canMoveNext(D(1, 5), D(15, 5))).toBe(false);
  });

  it("当前月晚于 max 所在月时不能往后翻", () => {
    flush();
    expect(canMoveNext(D(1, 5), D(1, 3))).toBe(false);
  });

  it("跨年比较", () => {
    flush();
    expect(canMoveNext(D(1, 11, 2023), D(1, 0, 2024))).toBe(true);
    flush();
    expect(canMoveNext(D(1, 0, 2025), D(1, 11, 2024))).toBe(false);
  });

  it("忽略传入日期的『日』部分", () => {
    flush();
    expect(canMoveNext(D(1, 5), D(30, 5))).toBe(false);
  });
});

describe("chunkIntoWeeks", () => {
  it("把 7 天切成一周", () => {
    const days = Array.from({ length: 7 }, (_, i) => D(i + 1));

    flush();

    expect(chunkIntoWeeks(days)).toEqual([days]);
  });

  it("把 14 天切成两周", () => {
    const days = Array.from({ length: 14 }, (_, i) => D(i + 1));
    const weeks = chunkIntoWeeks(days);

    flush();

    expect(weeks).toHaveLength(2);
    flush();
    expect(weeks[0]).toHaveLength(7);
    flush();
    expect(weeks[1]).toHaveLength(7);
  });

  it("35 天（真实日历网格长度）切成 5 周", () => {
    const days = Array.from({ length: 35 }, (_, i) => D(i + 1));

    flush();

    expect(chunkIntoWeeks(days)).toHaveLength(5);
  });

  it("最后不足 7 天也保留为一组", () => {
    const days = Array.from({ length: 10 }, (_, i) => D(i + 1));
    const weeks = chunkIntoWeeks(days);

    flush();

    expect(weeks).toHaveLength(2);
    flush();
    expect(weeks[1]).toHaveLength(3);
  });

  it("空数组返回空数组", () => {
    flush();
    expect(chunkIntoWeeks([])).toEqual([]);
  });

  it("不修改传入的数组", () => {
    const days = Array.from({ length: 7 }, (_, i) => D(i + 1));
    chunkIntoWeeks(days);

    flush();

    expect(days).toHaveLength(7);
  });
});

describe("isDayDisabled - CalendarDayMatcher", () => {
  it("精确日期 matcher", () => {
    expect(isDayDisabled(D(10), { disabled: D(10) })).toBe(true);
    expect(isDayDisabled(D(11), { disabled: D(10) })).toBe(false);
  });

  it("from/to 区间含端点", () => {
    const disabled = { from: D(10), to: D(12) };
    expect(isDayDisabled(D(9), { disabled })).toBe(false);
    expect(isDayDisabled(D(10), { disabled })).toBe(true);
    expect(isDayDisabled(D(12), { disabled })).toBe(true);
    expect(isDayDisabled(D(13), { disabled })).toBe(false);
  });

  it("before / after matcher", () => {
    expect(isDayDisabled(D(9), { disabled: { before: D(10) } })).toBe(true);
    expect(isDayDisabled(D(10), { disabled: { before: D(10) } })).toBe(false);
    expect(isDayDisabled(D(11), { disabled: { after: D(10) } })).toBe(true);
    expect(isDayDisabled(D(10), { disabled: { after: D(10) } })).toBe(false);
  });

  it("dayOfWeek matcher", () => {
    // 2024-06-10 是周一（1）
    expect(isDayDisabled(D(10), { disabled: { dayOfWeek: [1] } })).toBe(true);
    expect(isDayDisabled(D(11), { disabled: { dayOfWeek: [1] } })).toBe(false);
  });

  it("matcher 数组命中任一即禁用", () => {
    const disabled = [D(10), { dayOfWeek: [2] }];

    expect(isDayDisabled(D(10), { disabled })).toBe(true);
    expect(isDayDisabled(D(11), { disabled })).toBe(true);
    expect(isDayDisabled(D(12), { disabled })).toBe(false);
  });

  it("空 matcher 不匹配任何日期", () => {
    expect(isDayDisabled(D(10), { disabled: {} })).toBe(false);
  });

  it("同时给 before 与 after 时两者都要满足（AND）", () => {
    const disabled = { after: D(10), before: D(20) };
    expect(isDayDisabled(D(5), { disabled })).toBe(false);
    expect(isDayDisabled(D(11), { disabled })).toBe(true);
    expect(isDayDisabled(D(19), { disabled })).toBe(true);
    expect(isDayDisabled(D(21), { disabled })).toBe(false);
  });

  it("from / to 都未定义时不匹配任何日期", () => {
    expect(isDayDisabled(D(10), { disabled: { from: undefined } })).toBe(false);
    expect(isDayDisabled(D(10), { disabled: { to: undefined } })).toBe(false);
  });

  it("matcher 字段显式为 undefined 时不匹配任何日期", () => {
    const disabled = [
      { dayOfWeek: undefined },
      { before: undefined },
      { after: undefined },
    ];
    expect(
      disabled.every((matcher) => !isDayDisabled(D(10), { disabled: matcher })),
    ).toBe(true);
  });

  it("matcher 不能绕过 min/max 硬边界", () => {
    expect(
      isDayDisabled(D(9), { min: D(10), disabled: { dayOfWeek: [0] } }),
    ).toBe(true);
  });
});
