import { describe, expect, it } from "vitest";
import { toPopoverPlacement } from "~/components/popover/PopoverContent/PopoverContent.utils";

/** 逻辑 side 必须按 dir 映射到物理方向；否则 RTL 下 inline-start 会朝左弹。 */
describe("toPopoverPlacement", () => {
  it("RTL 下 top/bottom 的 start/end 映射到物理对齐", () => {
    expect(toPopoverPlacement("top", "start", "rtl")).toBe("top-end");
    expect(toPopoverPlacement("bottom", "end", "rtl")).toBe("bottom-start");
  });

  it("inline-start 在 rtl 下映射到右侧", () => {
    expect(toPopoverPlacement("inline-start", "center", "rtl")).toBe("right");
  });

  it("inline-end 在 ltr 下映射到右侧、rtl 下映射到左侧", () => {
    expect(toPopoverPlacement("inline-end", "start", "ltr")).toBe(
      "right-start",
    );
    expect(toPopoverPlacement("inline-end", "end", "rtl")).toBe("left-end");
  });

  it("物理 side 不受 dir 影响，缺省 dir 按 ltr", () => {
    expect(toPopoverPlacement("top", "center")).toBe("top");
    expect(toPopoverPlacement("inline-start", "center")).toBe("left");
  });
});
