import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Select } from "~/components/select/Select/Select";
import { SelectContent } from "~/components/select/SelectContent/SelectContent";
import { SelectItem } from "~/components/select/SelectItem/SelectItem";
import { SelectTrigger } from "~/components/select/SelectTrigger/SelectTrigger";
import { SelectValue } from "~/components/select/SelectValue/SelectValue";

/**
 * role="combobox" 的可访问名称不能来自内容（axe button-name），
 * 因此 trigger 必须用 aria-labelledby 指向 SelectValue，或在没有 SelectValue
 * 时退回 aria-label。
 */
function trigger(): HTMLElement {
  return document.querySelector('[role="combobox"]') as HTMLElement;
}

describe("SelectTrigger - 可访问名称", () => {
  it("有 SelectValue 时用 aria-labelledby 指向 value 元素", () => {
    render(() => (
      <Select defaultValue="a">
        <SelectTrigger>
          <SelectValue placeholder="选择" />
        </SelectTrigger>
      </Select>
    ));

    flush();

    const value = document.querySelector(
      '[data-slot="select-value"]',
    ) as HTMLElement;
    expect(trigger()).toHaveAttribute("aria-labelledby", value.id);
    flush();
    expect(trigger()).not.toHaveAttribute("aria-label");
    flush();
    expect(trigger().textContent).toContain("选择");
  });

  it("没有 SelectValue 时退回 aria-label=Select", () => {
    render(() => (
      <Select>
        <SelectTrigger>自定义内容</SelectTrigger>
      </Select>
    ));

    flush();

    expect(trigger()).toHaveAttribute("aria-label", "Select");
    flush();
    expect(trigger()).not.toHaveAttribute("aria-labelledby");
  });

  it("用户显式 aria-label 优先于默认值", () => {
    render(() => (
      <Select>
        <SelectTrigger aria-label="选择国家" />
      </Select>
    ));

    flush();

    expect(trigger()).toHaveAttribute("aria-label", "选择国家");
  });

  it("有 SelectValue 时用户显式 aria-label 仍然优先，不再输出 aria-labelledby", () => {
    render(() => (
      <Select defaultValue="a">
        <SelectTrigger aria-label="选择水果">
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
      </Select>
    ));

    flush();

    expect(trigger()).toHaveAttribute("aria-label", "选择水果");
    expect(trigger()).not.toHaveAttribute("aria-labelledby");
  });

  it("SelectValue 没有可见文本时回退到 aria-label=Select", () => {
    render(() => (
      <Select>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
      </Select>
    ));

    flush();

    expect(trigger()).toHaveAttribute("aria-label", "Select");
    expect(trigger()).not.toHaveAttribute("aria-labelledby");
  });

  it("用户显式 aria-labelledby 优先且不补默认 aria-label", () => {
    render(() => (
      <Select defaultValue="a">
        <SelectTrigger aria-labelledby="external-label">
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
      </Select>
    ));

    flush();

    expect(trigger()).toHaveAttribute("aria-labelledby", "external-label");
    expect(trigger()).not.toHaveAttribute("aria-label");
  });

  it("受控 value 从空变为有值时动态建立 aria-labelledby 关联", async () => {
    const [value, setValue] = createSignal<string | null>(null);
    render(() => (
      <Select value={value()} onValueChange={setValue}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">A</SelectItem>
        </SelectContent>
      </Select>
    ));
    await Promise.resolve();
    await Promise.resolve();
    flush();

    expect(trigger()).toHaveAttribute("aria-label", "Select");
    expect(trigger()).not.toHaveAttribute("aria-labelledby");

    setValue("a");
    flush();

    const valueEl = document.querySelector('[data-slot="select-value"]')!;
    expect(trigger()).not.toHaveAttribute("aria-label");
    expect(trigger()).toHaveAttribute("aria-labelledby", valueEl.id);
  });
});

describe("SelectTrigger - 用户事件可取消", () => {
  it("disabled 时点击与键盘都不打开", () => {
    render(() => (
      <Select disabled>
        <SelectTrigger />
      </Select>
    ));

    flush();
    trigger().dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");

    fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("onClick / onKeyDown preventDefault 时不打开", () => {
    render(() => (
      <Select>
        <SelectTrigger
          onClick={(event) => event.preventDefault()}
          onKeyDown={(event) => event.preventDefault()}
        />
      </Select>
    ));

    flush();
    fireEvent.click(trigger());
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");

    fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    flush();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });
});
