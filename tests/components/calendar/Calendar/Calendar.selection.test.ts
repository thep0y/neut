import { describe, expect, it } from "vitest";
import {
  isDateSelected,
  isRangeEnd,
  isRangeMiddle,
  isRangeStart,
  nextSelected,
} from "~/components/calendar/Calendar/Calendar.selection";
import { flush } from "solid-js";

/** 便于断言的固定日期 */
const D = (day: number, month = 5) => new Date(2024, month, day);

describe("isRangeStart", () => {
  it("与 from 同一天时为 true", () => {
    flush();
    expect(isRangeStart({ from: D(10), to: D(20) }, D(10))).toBe(true);
  });

  it("不是 from 时为 false", () => {
    flush();
    expect(isRangeStart({ from: D(10), to: D(20) }, D(11))).toBe(false);
  });

  it("没有 from 时为 false", () => {
    flush();
    expect(isRangeStart({ to: D(20) }, D(20))).toBe(false);
  });

  it("选中值是 Date / 数组 / undefined 时为 false（非区间模式）", () => {
    flush();
    expect(isRangeStart(D(10), D(10))).toBe(false);
    flush();
    expect(isRangeStart([D(10)], D(10))).toBe(false);
    flush();
    expect(isRangeStart(undefined, D(10))).toBe(false);
  });

  it("忽略时间部分（同一天不同时刻也算）", () => {
    flush();
    expect(isRangeStart({ from: new Date(2024, 5, 10, 23, 59) }, D(10))).toBe(
      true,
    );
  });
});

describe("isRangeEnd", () => {
  it("与 to 同一天时为 true", () => {
    flush();
    expect(isRangeEnd({ from: D(10), to: D(20) }, D(20))).toBe(true);
  });

  it("没有 to 时为 false", () => {
    flush();
    expect(isRangeEnd({ from: D(10) }, D(10))).toBe(false);
  });

  it("非区间选中值时为 false", () => {
    flush();
    expect(isRangeEnd(D(20), D(20))).toBe(false);
  });
});

describe("isRangeMiddle", () => {
  it("严格落在两端之间时为 true", () => {
    flush();
    expect(isRangeMiddle({ from: D(10), to: D(20) }, D(15))).toBe(true);
  });

  it("两端本身不算 middle", () => {
    flush();
    expect(isRangeMiddle({ from: D(10), to: D(20) }, D(10))).toBe(false);
    flush();
    expect(isRangeMiddle({ from: D(10), to: D(20) }, D(20))).toBe(false);
  });

  it("区间之外为 false", () => {
    flush();
    expect(isRangeMiddle({ from: D(10), to: D(20) }, D(21))).toBe(false);
  });

  it("缺 from 或 to 时为 false（区间未完整）", () => {
    flush();
    expect(isRangeMiddle({ from: D(10) }, D(15))).toBe(false);
    flush();
    expect(isRangeMiddle({ to: D(20) }, D(15))).toBe(false);
  });
});

describe("isDateSelected - single", () => {
  it("与选中日期同一天时为 true", () => {
    flush();
    expect(isDateSelected("single", D(10), D(10))).toBe(true);
  });

  it("不同天时为 false", () => {
    flush();
    expect(isDateSelected("single", D(10), D(11))).toBe(false);
  });

  it("选中值是 undefined / 数组 / 区间时为 false", () => {
    flush();
    expect(isDateSelected("single", undefined, D(10))).toBe(false);
    flush();
    expect(isDateSelected("single", [D(10)], D(10))).toBe(false);
    flush();
    expect(isDateSelected("single", { from: D(10) }, D(10))).toBe(false);
  });
});

describe("isDateSelected - multiple", () => {
  it("在数组中时为 true", () => {
    flush();
    expect(isDateSelected("multiple", [D(10), D(12)], D(12))).toBe(true);
  });

  it("不在数组中时为 false", () => {
    flush();
    expect(isDateSelected("multiple", [D(10)], D(12))).toBe(false);
  });

  it("空数组 / 非数组选中值时均为 false", () => {
    flush();
    expect(isDateSelected("multiple", [], D(10))).toBe(false);
    flush();
    expect(isDateSelected("multiple", D(10), D(10))).toBe(false);
    flush();
    expect(isDateSelected("multiple", undefined, D(10))).toBe(false);
  });
});

describe("isDateSelected - range", () => {
  const range = { from: D(10), to: D(20) };

  it("起点 / 终点 / 区间内部都为 true", () => {
    flush();
    expect(isDateSelected("range", range, D(10))).toBe(true);
    flush();
    expect(isDateSelected("range", range, D(20))).toBe(true);
    flush();
    expect(isDateSelected("range", range, D(15))).toBe(true);
  });

  it("区间之外为 false", () => {
    flush();
    expect(isDateSelected("range", range, D(21))).toBe(false);
    flush();
    expect(isDateSelected("range", range, D(9))).toBe(false);
  });

  it("只有 from 时仅起点为 true", () => {
    flush();
    expect(isDateSelected("range", { from: D(10) }, D(10))).toBe(true);
    flush();
    expect(isDateSelected("range", { from: D(10) }, D(11))).toBe(false);
  });

  it("只有 to 时仅终点为 true", () => {
    flush();
    expect(isDateSelected("range", { to: D(20) }, D(20))).toBe(true);
    flush();
    expect(isDateSelected("range", { to: D(20) }, D(19))).toBe(false);
  });

  it("选中值为 undefined / Date / 数组时均为 false", () => {
    flush();
    expect(isDateSelected("range", undefined, D(10))).toBe(false);
    flush();
    expect(isDateSelected("range", D(10), D(10))).toBe(false);
    flush();
    expect(isDateSelected("range", [D(10)], D(10))).toBe(false);
  });

  it("from 与 to 为同一天时该天仍算选中", () => {
    flush();
    expect(isDateSelected("range", { from: D(10), to: D(10) }, D(10))).toBe(
      true,
    );
  });
});

describe("nextSelected - single", () => {
  it("未选中时选中该天", () => {
    flush();
    expect(nextSelected("single", undefined, D(10))).toEqual(D(10));
  });

  it("点击已选中的同一天时取消选中（返回 undefined）", () => {
    flush();
    expect(nextSelected("single", D(10), D(10))).toBeUndefined();
  });

  it("点击另一天时改为新日期", () => {
    flush();
    expect(nextSelected("single", D(10), D(12))).toEqual(D(12));
  });

  it("忽略选中值的旧类型（非 Date 时按未选中处理）", () => {
    flush();
    expect(nextSelected("single", [D(10)], D(12))).toEqual(D(12));
    flush();
    expect(nextSelected("single", { from: D(10) }, D(12))).toEqual(D(12));
  });
});

describe("nextSelected - multiple", () => {
  it("从空开始追加", () => {
    flush();
    expect(nextSelected("multiple", undefined, D(10))).toEqual([D(10)]);
  });

  it("追加到已有数组末尾（保持原顺序）", () => {
    flush();
    expect(nextSelected("multiple", [D(9), D(11)], D(10))).toEqual([
      D(9),
      D(11),
      D(10),
    ]);
  });

  it("点击已存在的日期时移除它", () => {
    flush();
    expect(nextSelected("multiple", [D(9), D(10), D(11)], D(10))).toEqual([
      D(9),
      D(11),
    ]);
  });

  it("移除后数组为空时返回空数组（不是 undefined）", () => {
    flush();
    expect(nextSelected("multiple", [D(10)], D(10))).toEqual([]);
  });

  it("不修改传入的数组（不可变）", () => {
    const current = [D(9), D(10)];
    nextSelected("multiple", current, D(10));

    flush();

    expect(current).toEqual([D(9), D(10)]);
  });

  it("选中值不是数组时按空数组处理", () => {
    flush();
    expect(nextSelected("multiple", D(9), D(10))).toEqual([D(10)]);
  });
});

describe("nextSelected - range", () => {
  it("未选中时第一次点击只设起点", () => {
    flush();
    expect(nextSelected("range", undefined, D(10))).toEqual({ from: D(10) });
  });

  it("已有完整区间时重新开始（只设起点）", () => {
    flush();
    expect(nextSelected("range", { from: D(1), to: D(5) }, D(10))).toEqual({
      from: D(10),
    });
  });

  it("点击晚于起点的日期时形成区间", () => {
    flush();
    expect(nextSelected("range", { from: D(10) }, D(20))).toEqual({
      from: D(10),
      to: D(20),
    });
  });

  it("点击早于起点的日期时交换两端", () => {
    flush();
    expect(nextSelected("range", { from: D(20) }, D(10))).toEqual({
      from: D(10),
      to: D(20),
    });
  });

  it("点击与起点同一天时形成零长度区间", () => {
    flush();
    expect(nextSelected("range", { from: D(10) }, D(10))).toEqual({
      from: D(10),
      to: D(10),
    });
  });

  it("只有 to 时视为重新开始（只设 from）", () => {
    flush();
    expect(nextSelected("range", { to: D(20) }, D(10))).toEqual({
      from: D(10),
    });
  });
});
