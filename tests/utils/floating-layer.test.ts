import { describe, expect, it } from "vitest";
import {
  FLOATING_CONTENT_SELECTOR,
  NESTED_FLOATING_CONTENT_SELECTOR,
  isInsideFloatingLayer,
} from "~/utils";

describe("floating-layer", () => {
  it("选择器覆盖所有 Portal 内容槽位", () => {
    for (const slot of [
      "select-content",
      "combobox-content",
      "dropdown-menu-content",
      "context-menu-sub-content",
      "popover-content",
      "hover-card-content",
      "tooltip-content",
      "dialog-content",
      "alert-dialog-content",
      "sheet-content",
      "drawer-popup",
    ]) {
      expect(FLOATING_CONTENT_SELECTOR).toContain(`[data-slot="${slot}"]`);
    }
  });

  it("嵌套选择器排除 Dialog/Sheet/Drawer 等根浮层", () => {
    const dialog = document.createElement("div");
    dialog.dataset.slot = "dialog-content";
    const child = document.createElement("button");
    dialog.append(child);

    expect(NESTED_FLOATING_CONTENT_SELECTOR).toContain(
      '[data-slot="popover-content"]',
    );
    expect(NESTED_FLOATING_CONTENT_SELECTOR).not.toContain(
      '[data-slot="dialog-content"]',
    );
    expect(isInsideFloatingLayer(child, NESTED_FLOATING_CONTENT_SELECTOR)).toBe(
      false,
    );
    expect(isInsideFloatingLayer(child)).toBe(true);
  });

  it("元素在浮层内返回 true，外部/非元素返回 false", () => {
    const layer = document.createElement("div");
    layer.dataset.slot = "popover-content";
    const child = document.createElement("button");
    layer.append(child);
    document.body.append(layer);

    expect(isInsideFloatingLayer(child)).toBe(true);
    expect(isInsideFloatingLayer(document.body)).toBe(false);
    expect(isInsideFloatingLayer(null)).toBe(false);
    expect(
      isInsideFloatingLayer("not-an-element" as unknown as EventTarget),
    ).toBe(false);

    layer.remove();
  });
});
