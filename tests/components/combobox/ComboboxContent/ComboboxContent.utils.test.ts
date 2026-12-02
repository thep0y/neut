import { describe, expect, it } from "vitest";
import { toPlacement } from "~/components/combobox/ComboboxContent/ComboboxContent.utils";
import { flush } from "solid-js";

describe("toPlacement", () => {
  it("align=center 时退化为纯方向", () => {
    flush();
    expect(toPlacement("bottom", "center")).toBe("bottom");
  });

  it("align=start 时拼成 side-align", () => {
    flush();
    expect(toPlacement("top", "start")).toBe("top-start");
  });

  it("align=end 时拼成 side-align", () => {
    flush();
    expect(toPlacement("left", "end")).toBe("left-end");
  });
});
