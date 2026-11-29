import { describe, expect, it } from "vitest";
import {
  compareValues,
  includesFilterValue,
} from "~/components/data-table/data-table.utils";
import { flush } from "solid-js";

/** 默认比较与默认过滤：表格引擎的兜底行为，必须在没有自定义实现时可用。 */
describe("compareValues", () => {
  it("两个数字按大小比较", () => {
    flush();
    expect(compareValues(1, 2)).toBeLessThan(0);
    flush();
    expect(compareValues(2, 1)).toBeGreaterThan(0);
    flush();
    expect(compareValues(2, 2)).toBe(0);
  });

  it("两个 Date 按时间戳比较（不按星期名）", () => {
    flush();
    const earlier = new Date(2024, 0, 1);
    const later = new Date(2024, 5, 1);
    expect(compareValues(earlier, later)).toBeLessThan(0);
    flush();
    expect(compareValues(later, earlier)).toBeGreaterThan(0);
    flush();
    expect(compareValues(earlier, new Date(earlier.getTime()))).toBe(0);
  });

  it("其它类型按本地化字符串比较", () => {
    flush();
    expect(compareValues("a", "b")).toBeLessThan(0);
    flush();
    expect(compareValues("B", "a")).toBeGreaterThan(0);
    flush();
    expect(compareValues("a", "a")).toBe(0);
  });

  it("数字与字符串混合时也走字符串比较（不会 NaN）", () => {
    flush();
    expect(Number.isNaN(compareValues(1, "2"))).toBe(false);
    flush();
    expect(compareValues(10, "9")).toBeLessThan(0); // "10" < "9"
  });

  it("null / undefined 当成空串参与比较", () => {
    flush();
    expect(compareValues(null, "")).toBe(0);
    flush();
    expect(compareValues(undefined, null)).toBe(0);
    flush();
    expect(compareValues(null, "b")).toBeLessThan(0);
  });
});

describe("includesFilterValue", () => {
  it("大小写不敏感地做包含匹配", () => {
    flush();
    expect(includesFilterValue("Hello World", "hello")).toBe(true);
    flush();
    expect(includesFilterValue("Hello World", "WORLD")).toBe(true);
    flush();
    expect(includesFilterValue("Hello", "zzz")).toBe(false);
  });

  it("非字符串值先转成字符串", () => {
    flush();
    expect(includesFilterValue(123, "2")).toBe(true);
    flush();
    expect(includesFilterValue(true, "ru")).toBe(true);
  });

  it("null / undefined 安全处理", () => {
    flush();
    expect(includesFilterValue(null, "a")).toBe(false);
    flush();
    expect(includesFilterValue(undefined, "")).toBe(true);
    flush();
    expect(includesFilterValue("abc", null)).toBe(true);
  });
});
