import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ComboboxClear } from "~/components/combobox/ComboboxClear/ComboboxClear";
import { ComboboxInput } from "~/components/combobox/ComboboxInput/ComboboxInput";
import { bySlot, comboboxInput, renderCombobox } from "../test-utils";
import { flush } from "solid-js";

/**
 * `ComboboxClear`：清空按钮。一次点击要同时清空值、输入框、过滤词并关闭面板。
 */
function renderClear(
  options: Parameters<typeof renderCombobox>[0] = {},
  clearProps: {
    disabled?: boolean;
    class?: any;
    "aria-label"?: string;
  } = {},
) {
  return renderCombobox(
    { open: true, defaultValue: "apple", ...options },
    () => (
      <>
        <ComboboxInput />
        <ComboboxClear {...clearProps} />
      </>
    ),
  );
}

describe("ComboboxClear", () => {
  it("渲染为带 aria-label 的清除按钮", () => {
    renderClear();

    const clear = bySlot("combobox-clear");
    flush();
    expect(clear?.tagName).toBe("BUTTON");
    flush();
    expect(clear).toHaveAttribute("aria-label", "Clear");
  });

  it("图标带 pointer-events-none，不拦截按钮点击", () => {
    renderClear();
    flush();

    expect(bySlot("combobox-clear")?.querySelector("svg")).toHaveClass(
      "pointer-events-none",
    );
  });

  it("可覆盖 aria-label", () => {
    renderClear({}, { "aria-label": "清空" });

    flush();
    expect(bySlot("combobox-clear")).toHaveAttribute("aria-label", "清空");
  });

  it("点击后清空值、输入框与过滤词并关闭面板", async () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    renderCombobox(
      {
        open: true,
        defaultValue: "apple",
        onValueChange,
        onOpenChange,
      },
      () => (
        <>
          <ComboboxInput />
          <ComboboxClear />
        </>
      ),
    );
    const user = userEvent.setup();
    flush();
    expect(comboboxInput().value).toBe("apple");

    await user.click(bySlot("combobox-clear") as HTMLElement);

    flush();

    expect(onValueChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onValueChange).toHaveBeenCalledWith(null, expect.anything());
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    flush();
    expect(onOpenChange.mock.calls[0]?.[1]?.event).toBeInstanceOf(MouseEvent);
    flush();
    expect(comboboxInput().value).toBe("");
  });

  it("onValueChange 里 cancel() 时不清输入、不关面板", async () => {
    const onValueChange = vi.fn((_value, details) => details.cancel());
    const onOpenChange = vi.fn();
    renderCombobox(
      {
        open: true,
        defaultValue: "apple",
        onValueChange,
        onOpenChange,
      },
      () => (
        <>
          <ComboboxInput />
          <ComboboxClear />
        </>
      ),
    );
    const user = userEvent.setup();
    flush();

    await user.click(bySlot("combobox-clear") as HTMLElement);
    flush();

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(comboboxInput().value).toBe("apple");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("class 透传到按钮", () => {
    renderClear({}, { class: "my-clear" });

    flush();

    expect(bySlot("combobox-clear")).toHaveClass("my-clear");
  });

  it("根组件 disabled 时按钮禁用", () => {
    renderClear({ disabled: true });

    flush();

    expect(bySlot("combobox-clear")).toBeDisabled();
  });

  it("自身 disabled 时按钮禁用", () => {
    renderClear({}, { disabled: true });

    flush();

    expect(bySlot("combobox-clear")).toBeDisabled();
  });

  it("disabled 时点击不清空值", async () => {
    const onValueChange = vi.fn();
    renderClear({ onValueChange }, { disabled: true });
    const user = userEvent.setup();

    await user.click(bySlot("combobox-clear") as HTMLElement);

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
  });
});
