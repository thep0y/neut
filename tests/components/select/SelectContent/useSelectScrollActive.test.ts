import { createRoot, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { useSelectScrollActive } from "~/components/select/SelectContent/useSelectScrollActive";

describe("useSelectScrollActive", () => {
  it("高亮值没有对应 DOM 选项时静默返回", () => {
    const el = document.createElement("div");
    el.innerHTML = '<div data-value="apple"></div>';
    document.body.appendChild(el);

    expect(() => {
      createRoot((dispose) => {
        useSelectScrollActive(
          { activeValue: () => "missing" } as never,
          () => el,
        );
        flush();
        dispose();
      });
    }).not.toThrow();

    el.remove();
  });
});
