import { describe, expect, it } from "vitest";
import { cn } from "~/utils";
import { flush } from "solid-js";

describe("cn", () => {
  it("拼接多个 class 并用空格分隔", () => {
    flush();
    expect(cn("block", "text-sm")).toBe("block text-sm");
  });

  it("过滤 undefined 与 false", () => {
    flush();
    expect(cn("block", undefined, false, "text-sm")).toBe("block text-sm");
  });

  it("全部为空时返回空字符串", () => {
    flush();
    expect(cn(undefined, false)).toBe("");
  });

  it("用 tailwind-merge 解掉冲突的同类工具类，保留后者", () => {
    flush();
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("不冲突的类都被保留", () => {
    flush();
    expect(cn("flex items-center", "gap-2")).toBe("flex items-center gap-2");
  });
});
