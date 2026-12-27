import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Calendar } from "~/components/calendar/Calendar/Calendar";

const MAY_15 = new Date(2024, 4, 15);

function grid(): HTMLElement {
  return document.querySelector('[role="grid"]') as HTMLElement;
}

function dateButton(iso: string): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>(
    `button[data-date="${iso}"]`,
  );
}

async function tick() {
  await Promise.resolve();
  flush();
  await Promise.resolve();
}

function press(key: string) {
  grid().dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

describe("Calendar - 网格语义与 roving focus", () => {
  it("渲染 grid / row / gridcell 语义，日期按钮有完整可访问名", async () => {
    render(() => (
      <Calendar defaultMonth={MAY_15} selected={MAY_15} locale="en-US" />
    ));
    await tick();

    expect(grid()).toBeInTheDocument();
    expect(grid().querySelectorAll('[role="row"]').length).toBeGreaterThan(0);
    expect(grid().querySelectorAll('[role="gridcell"]').length).toBe(35);
    expect(dateButton("2024-05-15")).toHaveAttribute(
      "aria-label",
      "Wednesday, May 15, 2024",
    );
  });

  it("初始只有选中日期是 tab stop", async () => {
    render(() => (
      <Calendar defaultMonth={MAY_15} selected={MAY_15} locale="en-US" />
    ));
    await tick();

    const tabbable = grid().querySelectorAll('button[tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(dateButton("2024-05-15"));
  });

  it("方向键移动焦点并同步 roving tabindex", async () => {
    render(() => (
      <Calendar defaultMonth={MAY_15} selected={MAY_15} locale="en-US" />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();

    press("ArrowRight");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-16"));

    press("ArrowDown");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-23"));

    press("ArrowLeft");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-22"));

    press("ArrowUp");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-15"));

    const tabbable = grid().querySelectorAll('button[tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(dateButton("2024-05-15"));
  });

  it("RTL 下左右方向键与视觉方向一致", async () => {
    render(() => (
      <Calendar
        defaultMonth={MAY_15}
        selected={MAY_15}
        locale="en-US"
        dir="rtl"
      />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();

    press("ArrowLeft");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-16"));

    press("ArrowRight");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-15"));
  });

  it("dir=ltr 时左右键按视觉方向移动", async () => {
    render(() => (
      <Calendar
        defaultMonth={MAY_15}
        selected={MAY_15}
        locale="en-US"
        dir="ltr"
      />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();

    press("ArrowRight");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-16"));

    press("ArrowLeft");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-15"));
  });

  it("showOutsideDays=false 时外部日期不可聚焦、不可选", async () => {
    render(() => (
      <Calendar
        defaultMonth={MAY_15}
        selected={MAY_15}
        locale="en-US"
        showOutsideDays={false}
      />
    ));
    await tick();

    const outside = dateButton("2024-04-28")!;
    expect(outside).toBeDisabled();
    expect(outside).toHaveAttribute("tabindex", "-1");
    expect(outside.closest('[role="gridcell"]')).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(grid().querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
  });

  it("dir=auto 时按网格计算方向交换左右键", async () => {
    render(() => (
      <Calendar
        defaultMonth={MAY_15}
        selected={MAY_15}
        locale="en-US"
        dir="auto"
      />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();

    press("ArrowLeft");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-14"));
  });

  it("选中日禁用时 tab stop 回退到首个可用日期", async () => {
    render(() => (
      <Calendar
        defaultMonth={MAY_15}
        selected={new Date(2024, 4, 5)}
        locale="en-US"
        showOutsideDays={false}
        disabled={(date) => date.getDay() === 0}
      />
    ));
    await tick();

    const tabbable = grid().querySelectorAll('button[tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(dateButton("2024-05-01"));
  });

  it("全部禁用时仍回退到当前月第一天作为网格占位", async () => {
    render(() => (
      <Calendar
        defaultMonth={MAY_15}
        selected={MAY_15}
        locale="en-US"
        disabled={() => true}
      />
    ));
    await tick();

    expect(grid().querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
  });

  it("Home / End 移到本周首尾", async () => {
    render(() => (
      <Calendar defaultMonth={MAY_15} selected={MAY_15} locale="en-US" />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();

    press("Home");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-12"));

    press("End");
    await tick();
    expect(document.activeElement).toBe(dateButton("2024-05-18"));
  });

  it("PageDown 跨月翻页并把焦点落到目标日期", async () => {
    render(() => (
      <Calendar defaultMonth={MAY_15} selected={MAY_15} locale="en-US" />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();

    press("PageDown");
    await tick();
    await tick();

    expect(document.querySelector("button[data-date='2024-06-15']")).toBe(
      document.activeElement,
    );
  });
});

describe("Calendar - roving focus 边界", () => {
  it("没有选中值时，tab stop 落在第一个可用日期", async () => {
    render(() => <Calendar defaultMonth={MAY_15} locale="en-US" />);
    await tick();

    const tabbable = grid().querySelectorAll('button[tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(dateButton("2024-05-01"));
  });

  it("禁用的目标日期不会被键盘落焦", async () => {
    render(() => (
      <Calendar
        defaultMonth={MAY_15}
        selected={MAY_15}
        locale="en-US"
        disabled={(date) => date.getDate() === 16}
      />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();

    press("ArrowRight");
    await tick();

    expect(document.activeElement).toBe(dateButton("2024-05-15"));
  });

  it("ArrowRight 跨月时先翻月再把焦点落到下月 1 号", async () => {
    const may31 = new Date(2024, 4, 31);
    render(() => (
      <Calendar defaultMonth={may31} selected={may31} locale="en-US" />
    ));
    await tick();
    dateButton("2024-05-31")!.focus();

    press("ArrowRight");
    await tick();
    await tick();

    expect(document.activeElement).toBe(dateButton("2024-06-01"));
  });

  it("PageUp 回到上月同一天", async () => {
    render(() => (
      <Calendar defaultMonth={MAY_15} selected={MAY_15} locale="en-US" />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();

    press("PageUp");
    await tick();
    await tick();

    expect(document.activeElement).toBe(dateButton("2024-04-15"));
  });

  it("非导航键不拦截默认行为", async () => {
    render(() => <Calendar defaultMonth={MAY_15} locale="en-US" />);
    await tick();
    grid().focus();

    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    grid().dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });
});

describe("Calendar - roving focus 防御分支", () => {
  it("跨月目标被禁用时不翻月、不移动焦点", async () => {
    const may31 = new Date(2024, 4, 31);
    render(() => (
      <Calendar
        defaultMonth={may31}
        selected={may31}
        locale="en-US"
        disabled={(date) => date.getMonth() === 5 && date.getDate() === 1}
      />
    ));
    await tick();
    dateButton("2024-05-31")!.focus();

    press("ArrowRight");
    await tick();
    await tick();

    expect(document.activeElement).toBe(dateButton("2024-05-31"));
  });

  it("事件已被 preventDefault 时不再拦截", async () => {
    render(() => (
      <Calendar defaultMonth={MAY_15} selected={MAY_15} locale="en-US" />
    ));
    await tick();
    dateButton("2024-05-15")!.focus();
    grid().addEventListener("keydown", (event) => event.preventDefault(), {
      once: true,
    });

    press("ArrowRight");
    await tick();

    expect(document.activeElement).toBe(dateButton("2024-05-15"));
  });
});

describe("Calendar - 月末键盘翻页", () => {
  it("PageDown 从 1 月 31 日落到闰年 2 月 29 日", async () => {
    render(() => (
      <Calendar
        defaultMonth={new Date(2024, 0, 31)}
        selected={new Date(2024, 0, 31)}
        locale="en-US"
      />
    ));
    await tick();
    dateButton("2024-01-31")!.focus();

    press("PageDown");
    await tick();
    await tick();

    expect(document.activeElement).toBe(dateButton("2024-02-29"));
  });

  it("PageUp 从 3 月 31 日落到 2 月 29 日而不是留在 3 月", async () => {
    render(() => (
      <Calendar
        defaultMonth={new Date(2024, 2, 31)}
        selected={new Date(2024, 2, 31)}
        locale="en-US"
      />
    ));
    await tick();
    dateButton("2024-03-31")!.focus();

    press("PageUp");
    await tick();
    await tick();

    expect(document.activeElement).toBe(dateButton("2024-02-29"));
  });
});

describe("Calendar - 多月视图键盘导航", () => {
  it("ArrowRight 进入已展示的邻月时不翻走视图，并在到达 max 时仍停在原月份范围", async () => {
    render(() => (
      <Calendar
        numberOfMonths={2}
        defaultMonth={new Date(2024, 1, 1)}
        selected={new Date(2024, 1, 29)}
        max={new Date(2024, 2, 15)}
        locale="en-US"
      />
    ));
    await tick();
    dateButton("2024-02-29")!.focus();

    press("ArrowRight");
    await tick();
    await tick();

    const marchFirst = document.querySelector(
      'button[data-date="2024-03-01"]:not([data-outside="true"])',
    );
    expect(document.activeElement).toBe(marchFirst);
    expect(document.body.textContent).toContain("February 2024");
    expect(document.body.textContent).toContain("March 2024");
    expect(document.body.textContent).not.toContain("April 2024");

    press("ArrowRight");
    await tick();
    expect(document.activeElement).toBe(
      document.querySelector(
        'button[data-date="2024-03-02"]:not([data-outside="true"])',
      ),
    );
    expect(document.body.textContent).not.toContain("April 2024");
  });
});
