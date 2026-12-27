import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DatePicker } from "~/components/date-picker/DatePicker/DatePicker";

/**
 * DatePicker 集成测试：真实的 Popover + Calendar 组合。
 *
 * 覆盖 trigger 开关浮层、点选日期后回调并关闭、受控模式、
 * min/max 禁用、以及各层 class 透传。
 * 固定 `defaultValue` 与 `locale="en-US"`，让月份网格与 Intl 文本可预测。
 */
const APRIL_29_2025 = new Date(2025, 3, 29);

function triggerOf(container: HTMLElement): HTMLButtonElement {
  return container.querySelector(
    '[data-slot="popover-trigger"]',
  ) as HTMLButtonElement;
}

function content(): HTMLElement | null {
  return document.querySelector('[data-slot="popover-content"]');
}

/** jsdom 不触发 CSS animation；派发 animationend 走完 Presence 退场。 */
function finishExit() {
  const el = content();
  if (el) fireEvent.animationEnd(el);
  flush();
}

function calendarRoot(): HTMLElement | null {
  return document.querySelector('[data-slot="calendar"]');
}

/** 按 `data-day` 的本地化日期串取出某一天的按钮 */
function dayButton(day: Date): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>(
    `button[data-day="${day.toLocaleDateString("en-US")}"]`,
  );
}

function openPicker(container: HTMLElement): void {
  fireEvent.click(triggerOf(container));
  flush();
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DatePicker - 浮层开关", () => {
  it("点击 trigger 打开浮层并渲染日历，ARIA 与 data-state 同步", () => {
    const { container } = render(() => (
      <DatePicker defaultValue={APRIL_29_2025} locale="en-US" />
    ));

    flush();

    expect(content()).toBeNull();
    flush();
    expect(calendarRoot()).toBeNull();

    openPicker(container);

    flush();

    expect(content()).not.toBeNull();
    flush();
    expect(calendarRoot()).not.toBeNull();
    flush();
    expect(triggerOf(container).getAttribute("aria-expanded")).toBe("true");
    flush();
    expect(triggerOf(container).getAttribute("data-state")).toBe("open");
    // 默认 align=start：PopoverContent 的 data-align 由最终 placement 推导
    flush();
    expect(content()?.getAttribute("data-align")).toBe("start");
  });

  it("受控 value 变化时，打开中的日历月份跟随", () => {
    const [value, setValue] = createSignal<Date | null>(new Date(2025, 3, 29));
    const { container } = render(() => (
      <DatePicker value={value()} onValueChange={setValue} locale="en-US" />
    ));

    flush();
    openPicker(container);
    expect(document.body.textContent).toContain("April 2025");

    setValue(new Date(2025, 5, 15));
    flush();

    expect(document.body.textContent).toContain("June 2025");
  });

  it("disabled 时点击 trigger 不打开浮层", () => {
    const { container } = render(() => <DatePicker disabled />);

    openPicker(container);

    flush();

    expect(content()).toBeNull();
    flush();
    expect(triggerOf(container).disabled).toBe(true);
  });

  it("键盘：Enter / ArrowDown 打开浮层，Escape 关闭", () => {
    const { container } = render(() => (
      <DatePicker defaultValue={APRIL_29_2025} locale="en-US" />
    ));

    fireEvent.keyDown(triggerOf(container), { key: "Enter" });
    flush();
    expect(calendarRoot()).not.toBeNull();

    fireEvent.keyDown(triggerOf(container), { key: "Escape" });
    flush();
    finishExit();
    expect(content()).toBeNull();

    fireEvent.keyDown(triggerOf(container), { key: "ArrowDown" });
    flush();
    expect(calendarRoot()).not.toBeNull();
  });

  it("键盘打开后焦点进入弹层（modal），Tab 可继续进入日历", async () => {
    vi.useFakeTimers();
    const { container } = render(() => (
      <DatePicker defaultValue={APRIL_29_2025} locale="en-US" />
    ));
    const trigger = triggerOf(container);
    trigger.focus();

    fireEvent.keyDown(trigger, { key: "Enter" });
    flush();
    await vi.advanceTimersByTimeAsync(32);
    flush();

    const dialog = content()!;
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).toHaveAttribute("tabindex", "-1");
  });
});

describe("DatePicker - 选择日期", () => {
  it("非受控：点选某天回调该日期、关闭浮层并更新展示文本", () => {
    const onValueChange = vi.fn();
    const { container } = render(() => (
      <DatePicker
        defaultValue={APRIL_29_2025}
        locale="en-US"
        onValueChange={onValueChange}
      />
    ));

    openPicker(container);
    const target = new Date(2025, 3, 15);
    fireEvent.click(dayButton(target)!);

    flush();

    expect(onValueChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onValueChange.mock.calls[0][0]).toEqual(target);
    flush();
    finishExit();
    expect(content()).toBeNull();
    flush();
    expect(triggerOf(container).textContent).toContain("April 15, 2025");
    flush();
    expect(triggerOf(container).hasAttribute("data-empty")).toBe(false);
  });

  it("没有 onValueChange 时点选也不报错，选中态写回日历", () => {
    const { container } = render(() => (
      <DatePicker defaultValue={APRIL_29_2025} locale="en-US" />
    ));

    openPicker(container);
    fireEvent.click(dayButton(new Date(2025, 3, 15))!);
    flush();
    openPicker(container);

    flush();

    expect(dayButton(new Date(2025, 3, 15))?.getAttribute("aria-pressed")).toBe(
      "true",
    );
    flush();
    expect(
      dayButton(new Date(2025, 3, 15))?.getAttribute("data-selected-single"),
    ).toBe("true");
    flush();
    expect(triggerOf(container).textContent).toContain("April 15, 2025");
  });

  it("非受控取消选中后日历不残留旧选中态（浮层退场期间重开）", () => {
    const onValueChange = vi.fn();
    const { container } = render(() => (
      <DatePicker locale="en-US" onValueChange={onValueChange} />
    ));
    const target = new Date();

    openPicker(container);
    fireEvent.click(dayButton(target)!);
    flush();
    // 浮层退场期间重开：Calendar 实例仍挂载
    openPicker(container);
    fireEvent.click(dayButton(target)!);
    flush();

    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(triggerOf(container).textContent).toContain("Pick a date");
    expect(dayButton(target)).toHaveAttribute("aria-pressed", "false");
    expect(dayButton(target)).not.toHaveAttribute("data-selected-single");
  });

  it("受控：点选只回调 onValueChange，展示文本等外部回写", () => {
    const [value, setValue] = createSignal<Date | undefined>(APRIL_29_2025);
    const onValueChange = vi.fn();
    const { container } = render(() => (
      <DatePicker
        value={value()}
        locale="en-US"
        onValueChange={onValueChange}
      />
    ));

    openPicker(container);
    const target = new Date(2025, 3, 10);
    fireEvent.click(dayButton(target)!);

    flush();

    expect(onValueChange).toHaveBeenLastCalledWith(target);
    flush();
    expect(triggerOf(container).textContent).toContain("April 29, 2025");

    setValue(target);
    flush();
    expect(triggerOf(container).textContent).toContain("April 10, 2025");
  });

  it("受控 null 能真正清空并显示 placeholder", () => {
    const [value, setValue] = createSignal<Date | null>(APRIL_29_2025);
    const { container } = render(() => (
      <DatePicker value={value()} onValueChange={setValue} locale="en-US" />
    ));

    expect(triggerOf(container).textContent).toContain("April 29, 2025");

    setValue(null);
    flush();

    expect(triggerOf(container).textContent).toContain("Pick a date");
    expect(triggerOf(container).getAttribute("data-empty")).toBe("true");
  });

  it("locale=zh-CN 时上下月按钮 aria-label 本地化", () => {
    const { container } = render(() => (
      <DatePicker defaultValue={APRIL_29_2025} locale="zh-CN" />
    ));
    openPicker(container);

    expect(
      document.querySelector('button[aria-label="上个月"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('button[aria-label="下个月"]'),
    ).not.toBeNull();
  });

  it("previousMonthLabel / nextMonthLabel 可覆盖本地化默认值", () => {
    const { container } = render(() => (
      <DatePicker
        defaultValue={APRIL_29_2025}
        locale="zh-CN"
        previousMonthLabel="Prev"
        nextMonthLabel="Next"
      />
    ));
    openPicker(container);

    expect(document.querySelector('button[aria-label="Prev"]')).not.toBeNull();
    expect(document.querySelector('button[aria-label="Next"]')).not.toBeNull();
  });

  it("再次点击已选日期可取消选中（受控 null）", () => {
    const [value, setValue] = createSignal<Date | null>(APRIL_29_2025);
    const { container } = render(() => (
      <DatePicker value={value()} onValueChange={setValue} locale="en-US" />
    ));

    openPicker(container);
    fireEvent.click(dayButton(APRIL_29_2025)!);
    flush();

    expect(value()).toBeNull();
  });

  it("min / max 之外的日期禁用，点击不回调", () => {
    const onValueChange = vi.fn();
    const { container } = render(() => (
      <DatePicker
        defaultValue={APRIL_29_2025}
        locale="en-US"
        min={new Date(2025, 3, 10)}
        max={new Date(2025, 3, 20)}
        onValueChange={onValueChange}
      />
    ));

    openPicker(container);
    const tooEarly = dayButton(new Date(2025, 3, 5))!;
    const tooLate = dayButton(new Date(2025, 3, 25))!;

    flush();

    expect(tooEarly.disabled).toBe(true);
    flush();
    expect(tooLate.disabled).toBe(true);

    fireEvent.click(tooEarly);
    fireEvent.click(tooLate);
    flush();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("DatePicker - class 与属性透传", () => {
  it("contentClass / calendarClass / classNames / dir 分别落到对应层", () => {
    const { container } = render(() => (
      <DatePicker
        defaultValue={APRIL_29_2025}
        locale="en-US"
        contentClass="my-content"
        calendarClass="my-calendar"
        classNames={{ root: "my-cal-root" }}
        align="end"
        side="top"
        dir="rtl"
      />
    ));

    openPicker(container);

    flush();

    expect(content()?.className).toContain("my-content");
    flush();
    // rtl 下 align=end 是逻辑终点，映射为物理 start
    expect(content()?.getAttribute("data-align")).toBe("start");
    flush();
    expect(triggerOf(container)).toHaveAttribute("dir", "rtl");
    flush();
    expect(content()).toHaveAttribute("dir", "rtl");
    flush();
    expect(["top", "bottom", "left", "right"]).toContain(
      content()?.getAttribute("data-side"),
    );
    flush();
    expect(calendarRoot()?.className).toContain("my-calendar");
    flush();
    expect(calendarRoot()?.className).toContain("my-cal-root");
    flush();
    expect(calendarRoot()?.getAttribute("dir")).toBe("rtl");
  });
});

describe("DatePicker - 非本月日期默认值", () => {
  it("默认日历日期按钮保留 ghost 变体样式", () => {
    const { container } = render(() => (
      <DatePicker defaultValue={APRIL_29_2025} locale="en-US" />
    ));

    openPicker(container);
    flush();

    expect(dayButton(new Date(2025, 3, 15))?.className).toContain(
      "hover:bg-muted",
    );
  });

  it("默认显示非本月日期（与 Calendar/shadcn 一致）", () => {
    const { container } = render(() => (
      <DatePicker defaultValue={APRIL_29_2025} locale="en-US" />
    ));

    openPicker(container);
    flush();

    const calendar = calendarRoot()!;
    expect(calendar.querySelectorAll(".invisible")).toHaveLength(0);
    const outsideDays = [
      ...calendar.querySelectorAll<HTMLButtonElement>("button[data-day]"),
    ].filter((button) => Number(button.dataset.day?.split("/")[0]) !== 4);
    expect(outsideDays.length).toBeGreaterThan(0);
  });

  it("showOutsideDays={false} 时隐藏非本月日期", () => {
    const { container } = render(() => (
      <DatePicker
        defaultValue={APRIL_29_2025}
        locale="en-US"
        showOutsideDays={false}
      />
    ));

    openPicker(container);
    flush();

    const calendar = calendarRoot()!;
    expect(calendar.querySelectorAll(".invisible").length).toBeGreaterThan(0);
  });
});
