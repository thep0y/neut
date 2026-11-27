import { describe, expect, it } from "vitest";
import { dataBoolean } from "~/utils/data-boolean";

describe("dataBoolean", () => {
  it("true / false 映射为字符串", () => {
    expect(dataBoolean(true)).toBe("true");
    expect(dataBoolean(false)).toBe("false");
  });

  it("undefined 不输出属性", () => {
    expect(dataBoolean(undefined)).toBeUndefined();
  });
});
