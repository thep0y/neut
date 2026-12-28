import { fireEvent, render } from "@solidjs/testing-library";
import { For, createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TimePickerContext } from "~/components/time-picker/TimePicker/TimePicker.context";
import type { TimePickerUnit } from "~/components/time-picker/TimePicker/TimePicker.types";
import { useTimePickerColumn } from "~/components/time-picker/TimePickerColumn/useTimePickerColumn";
import { createRefEffect } from "~/utils";
import {
  createFakeTimePickerContext,
  type FakeTimePickerContextOptions,
  smallOptions,
} from "~tests/components/time-picker/test-utils";

/**
 * `useTimePickerColumn` 的交互算法测试。
 *
 * 按 TESTING.md §4.5 的做法给它一份**假的 TimePickerContextValue**，
 * 这样能构造真组件里难以出现的边界（空选项列、当前值不在选项里、单位不在 units 中），
 * 同时不断言 hook 内部实现，而是断言它写回的提交与焦点。
 */

/** 直接把 hook 的返回值渲染成可查询的 listbox 探针 */
function ColumnProbe(props: { unit: TimePickerUnit }) {
  const hook = useTimePickerColumn(() => ({ unit: props.unit }));

  return (
    <div
      ref={createRefEffect(hook.attachList)}
      role="listbox"
      data-unit={props.unit}
      aria-activedescendant={hook.activeOptionId()}
      tabindex={0}
    >
      <For each={hook.options()}>
        {(option) => (
          <div
            data-value={String(option.value)}
            id={hook.optionId(option.value)}
          >
            {option.label}
          </div>
        )}
      </For>
    </div>
  );
}

function mountColumns(
  options: Partial<FakeTimePickerContextOptions> & {
    units?: TimePickerUnit[];
    initialValues?: Partial<Record<TimePickerUnit, number | "AM" | "PM">>;
    containerDir?: "ltr" | "rtl";
  } = {},
) {
  const fake = createFakeTimePickerContext({
    units: options.units ?? ["hour", "minute"],
    options: options.options ?? smallOptions(),
    dir: options.dir,
    disabled: options.disabled,
    readOnly: options.readOnly,
  });

  for (const [unit, value] of Object.entries(options.initialValues ?? {})) {
    fake.setSelected(unit as TimePickerUnit, value);
  }

  const view = render(() => (
    <TimePickerContext value={fake.ctx}>
      <div dir={options.containerDir}>
        <For each={fake.ctx.units()}>
          {(unit) => <ColumnProbe unit={unit} />}
        </For>
      </div>
    </TimePickerContext>
  ));

  const list = (unit: TimePickerUnit): HTMLElement =>
    view.container.querySelector(`[data-unit="${unit}"]`) as HTMLElement;

  return { fake, list, ...view };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useTimePickerColumn - 选项与高亮", () => {
  it("选项来自 ctx.getOptions，并按 unit 渲染", () => {
    const { list } = mountColumns();

    flush();

    expect(
      Array.from(list("hour").querySelectorAll("[data-value]")).map((el) =>
        el.getAttribute("data-value"),
      ),
    ).toEqual(["0", "1", "2"]);
  });

  it("aria-activedescendant 指向选中项的 id（交叉引用成立）", () => {
    const { list } = mountColumns({ initialValues: { hour: 1 } });
    const selected = list("hour").querySelector('[data-value="1"]')!;

    flush();

    expect(list("hour")).toHaveAttribute("aria-activedescendant", selected.id);
  });

  it("无值时不做悬空的高亮", () => {
    const { list } = mountColumns();

    flush();

    expect(list("hour")).not.toHaveAttribute("aria-activedescendant");
  });

  it("当前值不在步长上时也不做悬空高亮（minuteStep=15 而值为 7）", () => {
    const { list } = mountColumns({
      options: {
        minute: [
          { value: 0, label: "00" },
          { value: 15, label: "15" },
        ],
      },
      initialValues: { minute: 7 },
    });

    flush();

    expect(list("minute")).not.toHaveAttribute("aria-activedescendant");
  });
});

describe("useTimePickerColumn - 方向键", () => {
  it("ArrowDown：当前值不在选项里时从第一项开始，并提交", () => {
    const { fake, list } = mountColumns();

    const notPrevented = fireEvent.keyDown(list("hour"), {
      key: "ArrowDown",
    });

    flush();

    expect(notPrevented).toBe(false);
    flush();
    expect(fake.commits).toHaveLength(1);
    flush();
    expect(fake.commits[0]!.unit).toBe("hour");
    flush();
    expect(fake.commits[0]!.value).toBe(0);
    flush();
    expect(fake.commits[0]!.options?.reason).toBe("keyboard");
    flush();
    expect(fake.commits[0]!.options?.trigger).toBe(list("hour"));
  });

  it("ArrowDown：从当前选中项向后推进", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 1 } });

    fireEvent.keyDown(list("hour"), { key: "ArrowDown" });

    flush();

    expect(fake.commits[0]!.value).toBe(2);
  });

  it("ArrowDown 在最后一项回绕到第一项", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 2 } });

    fireEvent.keyDown(list("hour"), { key: "ArrowDown" });

    flush();

    expect(fake.commits[0]!.value).toBe(0);
  });

  it("ArrowUp：当前值不在选项里时从最后一项开始", () => {
    const { fake, list } = mountColumns();

    fireEvent.keyDown(list("hour"), { key: "ArrowUp" });

    flush();

    expect(fake.commits[0]!.value).toBe(2);
  });

  it("ArrowUp 在第一项回绕到最后一项", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 0 } });

    fireEvent.keyDown(list("hour"), { key: "ArrowUp" });

    flush();

    expect(fake.commits[0]!.value).toBe(2);
  });

  it("空选项列时方向键放弃提交（不产生越界访问）", () => {
    const { fake, list } = mountColumns({
      options: { hour: [] },
      units: ["hour"],
    });

    fireEvent.keyDown(list("hour"), { key: "ArrowDown" });

    flush();

    expect(fake.commits).toHaveLength(0);
  });

  it("空选项列时 Home / End 放弃提交", () => {
    const { fake, list } = mountColumns({
      options: { hour: [] },
      units: ["hour"],
    });

    fireEvent.keyDown(list("hour"), { key: "Home" });
    fireEvent.keyDown(list("hour"), { key: "End" });

    flush();

    expect(fake.commits).toHaveLength(0);
  });

  it("Home 提交第一项、End 提交最后一项", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 1 } });

    fireEvent.keyDown(list("hour"), { key: "Home" });
    fireEvent.keyDown(list("hour"), { key: "End" });

    flush();

    expect(fake.commits.map((c) => c.value)).toEqual([0, 2]);
  });

  it("Enter / Space 只阻止默认滚动，不重复提交", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 1 } });

    flush();

    expect(fireEvent.keyDown(list("hour"), { key: "Enter" })).toBe(false);
    flush();
    expect(fireEvent.keyDown(list("hour"), { key: " " })).toBe(false);
    flush();
    expect(fake.commits).toHaveLength(0);
  });

  it("无法识别的按键不拦截也不提交", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 1 } });

    flush();

    expect(fireEvent.keyDown(list("hour"), { key: "a" })).toBe(true);
    flush();
    expect(fake.commits).toHaveLength(0);
  });

  it("disabled 时键盘完全不响应", () => {
    const { fake, list } = mountColumns({
      disabled: true,
      initialValues: { hour: 1 },
    });

    flush();

    expect(fireEvent.keyDown(list("hour"), { key: "ArrowDown" })).toBe(true);
    flush();
    expect(fake.commits).toHaveLength(0);
  });

  it("readOnly 时键盘完全不响应", () => {
    const { fake, list } = mountColumns({
      readOnly: true,
      initialValues: { hour: 1 },
    });

    flush();

    expect(fireEvent.keyDown(list("hour"), { key: "ArrowDown" })).toBe(true);
    flush();
    expect(fake.commits).toHaveLength(0);
  });
});

describe("useTimePickerColumn - 跨列移动", () => {
  it("ArrowRight 把焦点与 activeUnit 移到下一列", () => {
    const { fake, list } = mountColumns({
      units: ["hour", "minute"],
    });

    fireEvent.keyDown(list("hour"), { key: "ArrowRight" });

    flush();

    expect(fake.ctx.activeUnit()).toBe("minute");
    flush();
    expect(document.activeElement).toBe(list("minute"));
  });

  it("ArrowLeft 回绕到最后一列", () => {
    const { fake, list } = mountColumns({
      units: ["hour", "minute", "second"],
      initialValues: { hour: 1 },
    });

    fireEvent.keyDown(list("hour"), { key: "ArrowLeft" });

    flush();

    expect(fake.ctx.activeUnit()).toBe("second");
    flush();
    expect(document.activeElement).toBe(list("second"));
  });

  it("RTL 下左右方向语义取反", () => {
    const { fake, list } = mountColumns({
      units: ["hour", "minute", "second"],
      dir: "rtl",
    });

    fireEvent.keyDown(list("hour"), { key: "ArrowRight" });

    flush();

    expect(fake.ctx.activeUnit()).toBe("second");
    flush();
    expect(document.activeElement).toBe(list("second"));
  });

  it("dir=auto 时按容器实际计算方向处理左右键", () => {
    const { fake, list } = mountColumns({
      units: ["hour", "minute", "meridiem"],
      dir: "auto",
      containerDir: "rtl",
    });

    fireEvent.keyDown(list("hour"), { key: "ArrowLeft" });

    flush();

    expect(fake.ctx.activeUnit()).toBe("minute");
    flush();
    expect(document.activeElement).toBe(list("minute"));
  });

  it("显式 dir=ltr 时即使容器 rtl 仍按 ltr 移动", () => {
    const { fake, list } = mountColumns({
      units: ["hour", "minute", "meridiem"],
      dir: "ltr",
      containerDir: "rtl",
    });

    fireEvent.keyDown(list("hour"), { key: "ArrowLeft" });

    flush();

    expect(fake.ctx.activeUnit()).toBe("meridiem");
    flush();
    expect(document.activeElement).toBe(list("meridiem"));
  });

  it("当前列不在 units 中时不动焦点", () => {
    const fake = createFakeTimePickerContext({
      units: ["hour"],
      options: smallOptions(),
    });
    const view = render(() => (
      <TimePickerContext value={fake.ctx}>
        <ColumnProbe unit="meridiem" />
      </TimePickerContext>
    ));
    const list = view.container.querySelector(
      '[data-unit="meridiem"]',
    ) as HTMLElement;

    fireEvent.keyDown(list, { key: "ArrowRight" });

    flush();

    expect(fake.ctx.activeUnit()).toBeUndefined();
    flush();
    expect(document.activeElement).not.toBe(list);
  });

  it("列获得焦点时把 activeUnit 同步为自身", () => {
    const { fake, list } = mountColumns({ units: ["hour", "minute"] });

    fireEvent.focus(list("minute"));

    flush();

    expect(fake.ctx.activeUnit()).toBe("minute");
  });
});

describe("useTimePickerColumn - 滚动入视与注册", () => {
  function mockScrollLayout(
    list: HTMLElement,
    option: HTMLElement,
    layout: {
      offsetTop: number;
      offsetHeight: number;
      clientHeight: number;
      scrollTop?: number;
    },
  ) {
    Object.defineProperty(option, "offsetTop", {
      configurable: true,
      value: layout.offsetTop,
    });
    Object.defineProperty(option, "offsetHeight", {
      configurable: true,
      value: layout.offsetHeight,
    });
    Object.defineProperty(list, "clientHeight", {
      configurable: true,
      value: layout.clientHeight,
    });
    list.scrollTop = layout.scrollTop ?? 0;
  }

  it("选中项在视口上方时把列滚到该项顶部", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 0 } });
    const hourList = list("hour");
    const option = hourList.querySelector<HTMLElement>('[data-value="1"]')!;

    mockScrollLayout(hourList, option, {
      offsetTop: 10,
      offsetHeight: 20,
      clientHeight: 100,
      scrollTop: 40,
    });
    fake.setSelected("hour", 1);
    flush();

    expect(hourList.scrollTop).toBe(10);
  });

  it("选中项在视口下方时把列滚到该项底部可见", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 0 } });
    const hourList = list("hour");
    const option = hourList.querySelector<HTMLElement>('[data-value="1"]')!;

    mockScrollLayout(hourList, option, {
      offsetTop: 150,
      offsetHeight: 20,
      clientHeight: 100,
      scrollTop: 0,
    });
    fake.setSelected("hour", 1);
    flush();

    expect(hourList.scrollTop).toBe(70);
  });

  it("选中值没有对应选项时不改变列滚动", () => {
    const { fake, list } = mountColumns({ initialValues: { hour: 0 } });
    const hourList = list("hour");
    hourList.scrollTop = 30;

    fake.setSelected("hour", 99);
    flush();

    expect(hourList.scrollTop).toBe(30);
  });

  it("无值时不做滚动", () => {
    const { list } = mountColumns();

    flush();

    expect(list("hour").scrollTop).toBe(0);
  });

  it("卸载时注销列元素", () => {
    const { fake, unmount } = mountColumns({ units: ["hour"] });

    flush();

    expect(fake.ctx.getColumnElement("hour")).toBeDefined();

    unmount();

    flush();

    expect(fake.ctx.getColumnElement("hour")).toBeUndefined();
  });
});

describe("useTimePickerColumn - 响应式 unit（回归）", () => {
  it("父级用 signal 传 reactive unit：初值生效，后续改 unit 不重注册且零诊断", () => {
    const fake = createFakeTimePickerContext({
      units: ["hour", "minute"],
      options: smallOptions(),
    });
    const [unit, setUnit] = createSignal<TimePickerUnit>("hour");
    const view = render(() => (
      <TimePickerContext value={fake.ctx}>
        <ColumnProbe unit={unit()} />
      </TimePickerContext>
    ));
    flush();

    const element = view.container.querySelector(
      '[data-unit="hour"]',
    ) as HTMLElement;
    expect(fake.ctx.getColumnElement("hour")).toBe(element);
    expect(fake.ctx.getColumnElement("minute")).toBeUndefined();

    fireEvent.focus(element);
    flush();
    expect(fake.ctx.activeUnit()).toBe("hour");

    setUnit("minute");
    flush();

    // 选项派生跟随响应式 props；列仍按挂载时的 unit 注册（现有生命周期语义）。
    expect(
      Array.from(
        view.container.querySelectorAll<HTMLElement>("[data-value]"),
      ).map((el) => el.getAttribute("data-value")),
    ).toEqual(["0", "15"]);
    expect(element).toHaveAttribute("data-unit", "minute");
    expect(fake.ctx.getColumnElement("hour")).toBe(element);
    expect(fake.ctx.getColumnElement("minute")).toBeUndefined();
  });
});
