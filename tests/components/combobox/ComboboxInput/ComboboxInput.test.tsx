import { fireEvent } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ComboboxContent } from "~/components/combobox/ComboboxContent/ComboboxContent";
import { ComboboxInput } from "~/components/combobox/ComboboxInput/ComboboxInput";
import { ComboboxItem } from "~/components/combobox/ComboboxItem/ComboboxItem";
import { ComboboxList } from "~/components/combobox/ComboboxList/ComboboxList";
import { ComboboxTrigger } from "~/components/combobox/ComboboxTrigger/ComboboxTrigger";
import {
  bySlot,
  comboboxInput,
  comboboxOptions,
  renderCombobox,
} from "../test-utils";
import { flush } from "solid-js";

/**
 * `ComboboxInput`：`InputGroup` + 原生 input 的搜索框。
 *
 * 键盘分支（方向键环绕 / Enter 选中 active / Escape 关闭）、`showClear` 的
 * 显隐条件（`hasValue` 的空值判定）、"作为 Popup 子组件时自动聚焦"都在这里覆盖。
 */
function renderInput(
  options: Parameters<typeof renderCombobox>[0] = {},
  inputProps: Record<string, unknown> = {},
) {
  return renderCombobox({ open: true, ...options }, () => (
    <>
      <ComboboxInput placeholder="搜索" {...inputProps} />
      <ComboboxContent>
        <ComboboxList>
          {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    </>
  ));
}

describe("ComboboxInput - 渲染", () => {
  it("渲染 data-slot=input-group-control 的原生输入框", () => {
    renderInput();

    const input = bySlot("input-group-control");
    flush();
    expect(input?.tagName).toBe("INPUT");
    flush();
    expect(input).toHaveAttribute("placeholder", "搜索");
  });

  it("class 透传到 InputGroup 容器", () => {
    renderInput({}, { class: "my-input" });

    flush();

    expect(bySlot("input-group")).toHaveClass("my-input");
  });

  it("aria-invalid 透传到输入框", () => {
    renderInput({}, { "aria-invalid": true });

    flush();

    expect(comboboxInput()).toHaveAttribute("aria-invalid", "true");
  });

  it.each([
    [false, "false"],
    ["true", "true"],
    ["false", "false"],
    ["grammar", "grammar"],
    ["spelling", "spelling"],
  ])("aria-invalid=%s 时输出 %s", (input, expected) => {
    renderInput({}, { "aria-invalid": input });
    flush();

    expect(comboboxInput()).toHaveAttribute("aria-invalid", expected);
  });

  it("未传 aria-invalid 时不输出该属性", () => {
    renderInput();
    flush();

    expect(comboboxInput()).not.toHaveAttribute("aria-invalid");
  });

  it("透传 id/name/required 与 aria 命名属性", () => {
    renderInput(
      {},
      {
        id: "fruit-search",
        name: "fruit",
        required: true,
        "aria-label": "水果",
        "aria-labelledby": "fruit-label",
        "aria-describedby": "fruit-desc",
      },
    );

    flush();

    const input = comboboxInput();
    expect(input).toHaveAttribute("id", "fruit-search");
    expect(input).toHaveAttribute("name", "fruit");
    expect(input.required).toBe(true);
    expect(input).toHaveAttribute("aria-label", "水果");
    expect(input).toHaveAttribute("aria-labelledby", "fruit-label");
    expect(input).toHaveAttribute("aria-describedby", "fruit-desc");
  });

  it("children 渲染在输入组末尾", () => {
    renderInput({}, { children: <span data-slot="trailing">尾槽</span> });

    flush();

    expect(bySlot("trailing")).toHaveTextContent("尾槽");
  });

  it("根组件 disabled 时输入框禁用", () => {
    renderInput({ disabled: true });

    flush();

    expect(comboboxInput()).toBeDisabled();
  });

  it("自身 disabled 时输入框禁用", () => {
    renderInput({}, { disabled: true });

    flush();

    expect(comboboxInput()).toBeDisabled();
  });
});

describe("ComboboxInput - 清空按钮显隐", () => {
  it("showClear 默认 false 时不渲染清空按钮", () => {
    renderInput({ defaultValue: "apple" });

    flush();

    expect(bySlot("combobox-clear")).toBeNull();
  });

  it("showClear 且有字符串值时渲染清空按钮", () => {
    renderInput({ defaultValue: "apple" }, { showClear: true });

    flush();

    expect(bySlot("combobox-clear")).not.toBeNull();
  });

  it("showClear 但值为 null 时不渲染", () => {
    renderInput({ value: null }, { showClear: true });

    flush();

    expect(bySlot("combobox-clear")).toBeNull();
  });

  it("showClear 但值为空字符串时不渲染", () => {
    renderInput({ value: "" }, { showClear: true });

    flush();

    expect(bySlot("combobox-clear")).toBeNull();
  });

  it("showClear 且多选值为空数组时不渲染", () => {
    renderInput({ multiple: true, defaultValue: [] }, { showClear: true });

    flush();

    expect(bySlot("combobox-clear")).toBeNull();
  });

  it("showClear 且多选值非空时渲染", () => {
    renderInput(
      { multiple: true, defaultValue: ["apple"] },
      { showClear: true },
    );

    flush();

    expect(bySlot("combobox-clear")).not.toBeNull();
  });

  it("showClear 但 disabled 时不渲染", () => {
    renderInput({ disabled: true, defaultValue: "apple" }, { showClear: true });

    flush();

    expect(bySlot("combobox-clear")).toBeNull();
  });
});

describe("ComboboxInput - 输入与开关", () => {
  it("输入后过滤选项", async () => {
    renderInput();
    const user = userEvent.setup();

    await user.type(comboboxInput(), "ban");

    flush();

    expect(comboboxOptions().map((o) => o.textContent)).toEqual(["banana"]);
  });

  it("输入时请求打开面板", async () => {
    const onOpenChange = vi.fn();
    renderInput({ open: false, onOpenChange });
    const user = userEvent.setup();

    await user.type(comboboxInput(), "a");

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("聚焦时请求打开面板", () => {
    const onOpenChange = vi.fn();
    renderInput({ open: false, onOpenChange });

    fireEvent.focus(comboboxInput());

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("点击时请求打开面板", () => {
    const onOpenChange = vi.fn();
    renderInput({ open: false, onOpenChange });

    fireEvent.click(comboboxInput());

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("非多选下清空输入会同时清掉已选值", async () => {
    const onValueChange = vi.fn();
    renderInput({ defaultValue: "apple", onValueChange });
    const user = userEvent.setup();

    await user.clear(comboboxInput());

    flush();

    expect(onValueChange).toHaveBeenCalledWith(null, expect.anything());
    flush();
    expect(comboboxInput().value).toBe("");
  });

  it("非多选下输入非空字符不会清掉已选值", async () => {
    const onValueChange = vi.fn();
    renderInput({ defaultValue: "apple", onValueChange });
    const user = userEvent.setup();

    await user.type(comboboxInput(), "b");

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("多选下清空输入不改动已选值", async () => {
    const onValueChange = vi.fn();
    renderInput({ multiple: true, defaultValue: ["apple"], onValueChange });
    const user = userEvent.setup();

    await user.type(comboboxInput(), "a");
    await user.clear(comboboxInput());

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("ComboboxInput - 键盘", () => {
  it("ArrowDown 在关闭状态下请求打开并阻止默认行为", () => {
    const onOpenChange = vi.fn();
    renderInput({ open: false, onOpenChange });

    const notCanceled = fireEvent.keyDown(comboboxInput(), {
      key: "ArrowDown",
    });

    flush();

    expect(notCanceled).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("ArrowDown 在打开状态下高亮第一项", () => {
    renderInput({ open: true });

    fireEvent.keyDown(comboboxInput(), { key: "ArrowDown" });

    flush();

    flush();

    expect(comboboxOptions()[0]).toHaveAttribute("data-highlighted", "");
  });

  it("ArrowUp 从无高亮出发落在最后一项，并阻止默认行为（回归）", () => {
    // 此前用 (activeIndex - 1 + n) % n，activeIndex 为 -1 时得到 n-2：
    // 三项时会错误地停在第二项（banana）而不是末项（cherry）
    const onOpenChange = vi.fn();
    renderInput({
      open: true,
      items: ["apple", "banana", "cherry"],
      onOpenChange,
    });

    const notCanceled = fireEvent.keyDown(comboboxInput(), { key: "ArrowUp" });

    flush();

    expect(notCanceled).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(comboboxOptions()[2]).toHaveAttribute("data-highlighted", "");
    flush();
    expect(comboboxOptions()[1]).not.toHaveAttribute("data-highlighted");
  });

  it("Home / End 跳到第一项 / 最后一项（回归）", () => {
    renderInput({ open: true, items: ["apple", "banana", "cherry"] });

    fireEvent.keyDown(comboboxInput(), { key: "End" });

    flush();
    flush();
    expect(comboboxOptions()[2]).toHaveAttribute("data-highlighted", "");

    fireEvent.keyDown(comboboxInput(), { key: "Home" });

    flush();
    flush();
    expect(comboboxOptions()[0]).toHaveAttribute("data-highlighted", "");
  });

  it("两项时 ArrowUp 从无高亮出发落在第 1 项（回归）", () => {
    renderInput({ open: true, items: ["apple", "banana"] });

    fireEvent.keyDown(comboboxInput(), { key: "ArrowUp" });

    flush();

    flush();

    expect(comboboxOptions()[1]).toHaveAttribute("data-highlighted", "");
  });

  it("选项为空时 ArrowDown 把 activeIndex 置为 -1", () => {
    renderInput({ items: [] });

    fireEvent.keyDown(comboboxInput(), { key: "ArrowDown" });

    flush();

    flush();

    expect(comboboxOptions()).toHaveLength(0);
    flush();
    expect(document.querySelector("[data-highlighted]")).toBeNull();
  });

  it("选项为空时 ArrowUp 把 activeIndex 置为 -1", () => {
    renderInput({ items: [] });

    fireEvent.keyDown(comboboxInput(), { key: "ArrowUp" });

    flush();

    flush();

    expect(comboboxOptions()).toHaveLength(0);
    flush();
    expect(document.querySelector("[data-highlighted]")).toBeNull();
  });

  it("Enter 在打开时选中当前高亮项", () => {
    const onValueChange = vi.fn();
    renderInput({ open: true, onValueChange });

    fireEvent.keyDown(comboboxInput(), { key: "ArrowDown" });

    flush();
    fireEvent.keyDown(comboboxInput(), { key: "Enter" });
    flush();

    flush();

    expect(onValueChange).toHaveBeenCalledWith("apple", expect.anything());
  });

  it("Enter 在高亮为空时不选中任何项", () => {
    const onValueChange = vi.fn();
    renderInput({ items: [], onValueChange });

    fireEvent.keyDown(comboboxInput(), { key: "Enter" });

    flush();

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("Enter 在关闭状态下不选中", () => {
    const onValueChange = vi.fn();
    renderInput({ open: false, onValueChange });

    fireEvent.keyDown(comboboxInput(), { key: "Enter" });

    flush();

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("Escape 在打开时关闭面板", () => {
    const onOpenChange = vi.fn();
    renderInput({ onOpenChange });

    const notCanceled = fireEvent.keyDown(comboboxInput(), { key: "Escape" });

    flush();

    expect(notCanceled).toBe(false);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("Escape 在关闭状态下不回调", () => {
    const onOpenChange = vi.fn();
    renderInput({ open: false, onOpenChange });

    fireEvent.keyDown(comboboxInput(), { key: "Escape" });

    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("disabled 时方向键不打开面板", () => {
    const onOpenChange = vi.fn();
    renderInput({ open: false, disabled: true, onOpenChange });

    fireEvent.keyDown(comboboxInput(), { key: "ArrowDown" });

    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("ComboboxInput - Popup 模式自动聚焦", () => {
  it("已有外部锚点（Trigger）时打开后自动聚焦输入框", async () => {
    renderCombobox({ open: true, items: ["apple"] }, () => (
      <>
        <ComboboxTrigger>选择</ComboboxTrigger>
        <ComboboxContent>
          <ComboboxInput />
          <ComboboxList>
            {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
          </ComboboxList>
        </ComboboxContent>
      </>
    ));
    await Promise.resolve();

    flush();

    expect(document.activeElement).toBe(comboboxInput());
  });

  it("没有外部锚点时不抢焦点", async () => {
    renderCombobox({ open: true, items: ["apple"] }, () => <ComboboxInput />);
    await Promise.resolve();

    flush();

    expect(document.activeElement).not.toBe(comboboxInput());
  });
});

describe("ComboboxInput - 空列表与边界（回归新增分支）", () => {
  it("列表为空时 Home / End / 方向键都不高亮任何项", () => {
    renderInput({ open: true, items: [] });
    const target = comboboxInput();

    for (const key of ["Home", "End", "ArrowDown", "ArrowUp"]) {
      fireEvent.keyDown(target, { key });
      flush();
      flush();
      expect(target.getAttribute("aria-activedescendant"), key).toBeNull();
    }
  });

  it("在末项上按 ArrowUp 回退一项，而不是环绕", () => {
    renderInput({ open: true, items: ["apple", "banana", "cherry"] });

    fireEvent.keyDown(comboboxInput(), { key: "End" });

    flush();
    fireEvent.keyDown(comboboxInput(), { key: "ArrowUp" });
    flush();

    flush();

    expect(comboboxOptions()[1]).toHaveAttribute("data-highlighted", "");
  });

  it("在首项上按 ArrowUp 环绕到最后一项", () => {
    renderInput({ open: true, items: ["apple", "banana", "cherry"] });

    fireEvent.keyDown(comboboxInput(), { key: "Home" });

    flush();
    fireEvent.keyDown(comboboxInput(), { key: "ArrowUp" });
    flush();

    flush();

    expect(comboboxOptions()[2]).toHaveAttribute("data-highlighted", "");
  });

  it("ArrowDown 在末项上环绕回第一项", () => {
    renderInput({ open: true, items: ["apple", "banana", "cherry"] });

    fireEvent.keyDown(comboboxInput(), { key: "End" });

    flush();
    fireEvent.keyDown(comboboxInput(), { key: "ArrowDown" });
    flush();

    flush();

    expect(comboboxOptions()[0]).toHaveAttribute("data-highlighted", "");
  });

  it("禁用时键盘事件不改变高亮", () => {
    renderInput({ open: true, items: ["apple", "banana"], disabled: true });

    fireEvent.keyDown(comboboxInput(), { key: "ArrowDown" });

    flush();

    flush();

    expect(
      comboboxOptions().every(
        (option) => !option.hasAttribute("data-highlighted"),
      ),
    ).toBe(true);
  });
});
