import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ComboboxContent } from "~/components/combobox/ComboboxContent/ComboboxContent";
import { ComboboxItem } from "~/components/combobox/ComboboxItem/ComboboxItem";
import { ComboboxList } from "~/components/combobox/ComboboxList/ComboboxList";
import { ComboboxTrigger } from "~/components/combobox/ComboboxTrigger/ComboboxTrigger";
import { bySlot, renderCombobox } from "../test-utils";
import { flush } from "solid-js";
import type { JSX } from "@solidjs/web";

/**
 * `ComboboxTrigger`：弹层（Popup）模式的按钮触发器。
 *
 * 它同时承担"把自身登记为浮层锚点"的职责。
 */
function renderTrigger(
  options: Parameters<typeof renderCombobox>[0] = {},
  triggerProps: {
    disabled?: boolean;
    class?: any;
    "aria-label"?: string;
  } = {},
  children: JSX.Element | null = "选择水果",
) {
  return renderCombobox({ ...options }, () => (
    <>
      <ComboboxTrigger {...triggerProps}>{children}</ComboboxTrigger>
      <ComboboxContent>
        <ComboboxList>
          {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    </>
  ));
}

describe("ComboboxTrigger", () => {
  it("渲染为 data-slot=combobox-trigger 的按钮并展示 children", () => {
    renderTrigger();

    const trigger = bySlot("combobox-trigger");
    flush();
    expect(trigger?.tagName).toBe("BUTTON");
    flush();
    expect(trigger).toHaveTextContent("选择水果");
  });

  it("渲染下拉图标", () => {
    renderTrigger();

    flush();

    expect(bySlot("combobox-trigger-icon")).not.toBeNull();
  });

  it("关闭状态下点击请求打开", async () => {
    const onOpenChange = vi.fn();
    renderTrigger({ open: false, onOpenChange });
    const user = userEvent.setup();

    await user.click(bySlot("combobox-trigger") as HTMLElement);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("打开状态下点击请求关闭", async () => {
    const onOpenChange = vi.fn();
    renderTrigger({ open: true, onOpenChange });
    const user = userEvent.setup();

    await user.click(bySlot("combobox-trigger") as HTMLElement);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("非受控下点击真正打开面板", async () => {
    renderTrigger({ defaultOpen: false });
    const user = userEvent.setup();
    flush();
    expect(bySlot("combobox-content")).toBeNull();

    await user.click(bySlot("combobox-trigger") as HTMLElement);

    flush();

    expect(bySlot("combobox-content")).not.toBeNull();
  });

  it("根组件 disabled 时按钮禁用", () => {
    renderTrigger({ disabled: true });

    flush();

    expect(bySlot("combobox-trigger")).toBeDisabled();
  });

  it("自身 disabled 时按钮禁用", () => {
    renderTrigger({}, { disabled: true });

    flush();

    expect(bySlot("combobox-trigger")).toBeDisabled();
  });

  it("class 透传到按钮", () => {
    renderTrigger({}, { class: "my-trigger" });

    flush();

    expect(bySlot("combobox-trigger")).toHaveClass("my-trigger");
  });
});

describe("ComboboxTrigger - 可访问名称", () => {
  it("默认 aria-label=Toggle options（图标按钮必须有名称）", () => {
    renderTrigger({}, {}, null);

    flush();

    expect(bySlot("combobox-trigger")).toHaveAttribute(
      "aria-label",
      "Toggle options",
    );
  });

  it("有可见 children 时不输出默认 aria-label，由内容提供名称", () => {
    renderTrigger();

    flush();

    expect(bySlot("combobox-trigger")).not.toHaveAttribute("aria-label");
    expect(bySlot("combobox-trigger")).toHaveTextContent("选择水果");
  });

  it("用户 aria-label 覆盖默认值", () => {
    renderTrigger({}, { "aria-label": "切换选项" });

    flush();

    expect(bySlot("combobox-trigger")).toHaveAttribute(
      "aria-label",
      "切换选项",
    );
  });
});
