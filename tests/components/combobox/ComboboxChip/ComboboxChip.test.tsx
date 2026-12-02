import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ComboboxChip } from "~/components/combobox/ComboboxChip/ComboboxChip";
import { ComboboxChips } from "~/components/combobox/ComboboxChips/ComboboxChips";
import { bySlot, allBySlot, renderCombobox } from "../test-utils";
import { flush } from "solid-js";

/**
 * `ComboboxChip`：多选值的一颗 chip，默认带删除按钮（`showRemove !== false`）。
 */
function renderChip(
  options: Parameters<typeof renderCombobox>[0] = {},
  chipProps: Record<string, unknown> = {},
) {
  return renderCombobox(
    {
      multiple: true,
      defaultValue: ["apple", "banana"],
      open: true,
      ...options,
    },
    () => (
      <ComboboxChips>
        <ComboboxChip value="apple" {...chipProps}>
          apple
        </ComboboxChip>
      </ComboboxChips>
    ),
  );
}

describe("ComboboxChip", () => {
  it("渲染 chip 容器与内容", () => {
    renderChip();

    const chip = bySlot("combobox-chip");
    flush();
    expect(chip).not.toBeNull();
    flush();
    expect(chip).toHaveTextContent("apple");
  });

  it("class 透传到 chip 容器", () => {
    renderChip({}, { class: "my-chip" });

    flush();

    expect(bySlot("combobox-chip")).toHaveClass("my-chip");
  });

  it("默认渲染删除按钮", () => {
    renderChip();

    flush();

    expect(bySlot("combobox-chip-remove")).not.toBeNull();
    expect(bySlot("combobox-chip-remove")).toHaveAttribute(
      "aria-label",
      "Remove",
    );
  });

  it("showRemove=false 时不渲染删除按钮", () => {
    renderChip({}, { showRemove: false });

    flush();

    expect(bySlot("combobox-chip-remove")).toBeNull();
  });

  it("点击删除按钮把该项从多选中移除", async () => {
    const onValueChange = vi.fn();
    renderChip({ onValueChange });
    const user = userEvent.setup();

    await user.click(bySlot("combobox-chip-remove") as HTMLElement);

    flush();

    expect(onValueChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onValueChange).toHaveBeenCalledWith(["banana"], expect.anything());
  });

  it("删除按钮是无障碍按钮且有 data-slot", () => {
    renderChip();

    const button = allBySlot("combobox-chip-remove")[0];
    flush();
    expect(button.tagName).toBe("BUTTON");
    flush();
    expect(button).toHaveAttribute("type", "button");
  });
});
