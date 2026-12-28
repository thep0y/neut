import { render } from "@solidjs/testing-library";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTimePickerState,
  type TimePickerStateProps,
  useTimePickerContext,
} from "~/components/time-picker/TimePicker/TimePicker.context";
import { createSignal, flush } from "solid-js";

/**
 * `createTimePickerState` 是 TimePicker 的唯一状态源：受控/非受控值、派生配置、
 * 列注册表。这里直接驱动它（它只创建 signal，不依赖 DOM），组件层的行为在
 * `time-picker.integration.test.tsx` 里验证。
 */

function mountState(overrides: Partial<TimePickerStateProps> = {}) {
  // props 用可变对象：accessor 每次读取最新值，等价于 Solid 的响应式 props 代理
  const props: TimePickerStateProps = { ...overrides };
  return { state: createTimePickerState(props), props };
}

beforeEach(() => {
  // 让"无值时以交互时刻为基准"这条路径可复现
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2024, 5, 15, 10, 20, 30));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("createTimePickerState - 受控/非受控", () => {
  it("非受控：defaultValue 初始化内部值", () => {
    const { state } = mountState({ defaultValue: new Date(2024, 0, 1, 9, 5) });

    flush();

    expect(state.value()?.getHours()).toBe(9);
    flush();
    expect(state.value()?.getMinutes()).toBe(5);
  });

  it("非受控：没有 defaultValue 时初始无值", () => {
    const { state } = mountState();

    flush();

    expect(state.value()).toBeUndefined();
  });

  it("非受控：setUnitValue 写内部状态并回调 onValueChange", () => {
    const onValueChange = vi.fn();
    const { state } = mountState({
      defaultValue: new Date(2024, 0, 1, 9, 5),
      onValueChange,
    });

    state.setUnitValue("minute", 45, { reason: "option-press" });

    flush();

    expect(state.value()?.getHours()).toBe(9);
    flush();
    expect(state.value()?.getMinutes()).toBe(45);
    flush();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onValueChange.mock.calls[0]![0].getMinutes()).toBe(45);
    flush();
    expect(onValueChange.mock.calls[0]![1].reason).toBe("option-press");
  });

  it("非受控：无值时以本次交互时刻为基准，未操作字段的秒归零", () => {
    const { state } = mountState();

    state.setUnitValue("minute", 45);

    // 交互时刻被冻结在 2024-06-15 10:20:30
    flush();
    expect(state.value()?.getFullYear()).toBe(2024);
    flush();
    expect(state.value()?.getMonth()).toBe(5);
    flush();
    expect(state.value()?.getDate()).toBe(15);
    flush();
    expect(state.value()?.getHours()).toBe(10);
    flush();
    expect(state.value()?.getMinutes()).toBe(45);
    flush();
    expect(state.value()?.getSeconds()).toBe(0);
  });

  it("无值且只选小时时，分钟/秒/毫秒都从零开始", () => {
    const { state } = mountState();

    state.setUnitValue("hour", 9);

    flush();

    expect(state.value()?.getHours()).toBe(9);
    expect(state.value()?.getMinutes()).toBe(0);
    expect(state.value()?.getSeconds()).toBe(0);
    expect(state.value()?.getMilliseconds()).toBe(0);
  });

  it("非受控：跨午夜后首次选择使用当天日期，而不是挂载日期", () => {
    const { state } = mountState();

    vi.setSystemTime(new Date(2024, 5, 16, 0, 0, 1));
    state.setUnitValue("hour", 8);

    flush();
    expect(state.value()?.getMonth()).toBe(5);
    flush();
    expect(state.value()?.getDate()).toBe(16);
    flush();
    expect(state.value()?.getHours()).toBe(8);
  });

  it("受控：setUnitValue 只回调、不写内部状态", () => {
    const controlled = new Date(2024, 0, 1, 9, 5);
    const onValueChange = vi.fn();
    const { state } = mountState({ value: controlled, onValueChange });

    state.setUnitValue("minute", 45, { reason: "keyboard" });

    flush();

    expect(state.value()).toBe(controlled);
    flush();
    expect(state.value()?.getMinutes()).toBe(5);
    flush();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onValueChange.mock.calls[0]![0].getMinutes()).toBe(45);
  });

  it("受控：外部回写 props.value 后 UI 跟随", () => {
    const { state, props } = mountState({
      value: new Date(2024, 0, 1, 9, 0),
    });

    flush();

    expect(state.value()?.getHours()).toBe(9);

    props.value = new Date(2024, 0, 1, 17, 0);

    flush();

    expect(state.value()?.getHours()).toBe(17);
  });
});

describe("createTimePickerState - setUnitValue 的事件详情", () => {
  it("不传 options 时 reason 回退为 none", () => {
    const onValueChange = vi.fn();
    const { state } = mountState({
      defaultValue: new Date(2024, 0, 1, 9, 0),
      onValueChange,
    });

    state.setUnitValue("minute", 30);

    flush();

    expect(onValueChange.mock.calls[0]![1].reason).toBe("none");
    flush();
    expect(onValueChange.mock.calls[0]![1].event).toBeUndefined();
    flush();
    expect(onValueChange.mock.calls[0]![1].trigger).toBeUndefined();
  });

  it("透传 options 里的 reason / event / trigger", () => {
    const onValueChange = vi.fn();
    const event = new Event("click");
    const trigger = document.createElement("div");
    const { state } = mountState({
      defaultValue: new Date(2024, 0, 1, 9, 0),
      onValueChange,
    });

    state.setUnitValue("minute", 30, { reason: "input", event, trigger });

    const details = onValueChange.mock.calls[0]![1];
    flush();
    expect(details.reason).toBe("input");
    flush();
    expect(details.event).toBe(event);
    flush();
    expect(details.trigger).toBe(trigger);
  });

  it("回调里 cancel() 后非受控组件不提交本次变更", () => {
    const { state } = mountState({
      defaultValue: new Date(2024, 0, 1, 9, 0),
      onValueChange: (_value, details) => details.cancel(),
    });

    state.setUnitValue("minute", 45);

    flush();

    expect(state.value()?.getMinutes()).toBe(0);
  });

  it("回调里未 cancel() 时正常提交", () => {
    const seen: boolean[] = [];
    const { state } = mountState({
      defaultValue: new Date(2024, 0, 1, 9, 0),
      onValueChange: (_value, details) => {
        seen.push(details.isCanceled);
      },
    });

    state.setUnitValue("minute", 45);

    flush();

    expect(seen).toEqual([false]);
    flush();
    expect(state.value()?.getMinutes()).toBe(45);
  });

  it("disabled 时直接返回：不回调、不写状态", () => {
    const onValueChange = vi.fn();
    const { state } = mountState({
      defaultValue: new Date(2024, 0, 1, 9, 0),
      disabled: true,
      onValueChange,
    });

    state.setUnitValue("minute", 45);

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
    flush();
    expect(state.value()?.getMinutes()).toBe(0);
  });

  it("readOnly 时直接返回：不回调、不写状态", () => {
    const onValueChange = vi.fn();
    const { state } = mountState({
      defaultValue: new Date(2024, 0, 1, 9, 0),
      readOnly: true,
      onValueChange,
    });

    state.setUnitValue("minute", 45);

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
    flush();
    expect(state.value()?.getMinutes()).toBe(0);
  });
});

describe("createTimePickerState - 派生配置", () => {
  it("hourCycle 默认 24、可显式传 12", () => {
    flush();
    expect(mountState().state.hourCycle()).toBe(24);
    flush();
    expect(mountState({ hourCycle: 12 }).state.hourCycle()).toBe(12);
  });

  it("showSeconds 默认 false，只有显式 true 才为 true", () => {
    flush();
    expect(mountState().state.showSeconds()).toBe(false);
    flush();
    expect(mountState({ showSeconds: false }).state.showSeconds()).toBe(false);
    flush();
    expect(mountState({ showSeconds: true }).state.showSeconds()).toBe(true);
  });

  it("disabled / readOnly 只有显式 true 才为 true", () => {
    flush();
    expect(mountState().state.disabled()).toBe(false);
    flush();
    expect(mountState({ disabled: true }).state.disabled()).toBe(true);
    flush();
    expect(mountState().state.readOnly()).toBe(false);
    flush();
    expect(mountState({ readOnly: true }).state.readOnly()).toBe(true);
  });

  it("placeholder / dir 透传，placeholder 缺省按 locale 取默认文案", () => {
    flush();
    expect(mountState().state.placeholder()).toBe("Pick a time");
    flush();
    expect(mountState({ placeholder: "HH:mm" }).state.placeholder()).toBe(
      "HH:mm",
    );
    flush();
    expect(mountState().state.dir()).toBeUndefined();
    flush();
    expect(mountState({ dir: "rtl" }).state.dir()).toBe("rtl");
  });

  it("units 按 showSeconds / hourCycle 组合", () => {
    flush();
    expect(mountState().state.units()).toEqual(["hour", "minute"]);
    flush();
    expect(mountState({ showSeconds: true }).state.units()).toEqual([
      "hour",
      "minute",
      "second",
    ]);
    flush();
    expect(mountState({ hourCycle: 12 }).state.units()).toEqual([
      "hour",
      "minute",
      "meridiem",
    ]);
  });

  it("步长默认全为 1", () => {
    const { state } = mountState();

    flush();

    expect(state.getOptions("hour")).toHaveLength(24);
    flush();
    expect(state.getOptions("minute")).toHaveLength(60);
    flush();
    expect(state.getOptions("second")).toHaveLength(60);
  });

  it("步长透传到各列选项", () => {
    const { state } = mountState({
      hourStep: 6,
      minuteStep: 15,
      secondStep: 30,
    });

    flush();

    expect(state.getOptions("hour").map((o) => o.value)).toEqual([
      0, 6, 12, 18,
    ]);
    flush();
    expect(state.getOptions("minute").map((o) => o.value)).toEqual([
      0, 15, 30, 45,
    ]);
    flush();
    expect(state.getOptions("second").map((o) => o.value)).toEqual([0, 30]);
  });

  it("getOptions('meridiem') 走 Intl 文案", () => {
    const { state } = mountState({ hourCycle: 12, locale: "en-US" });

    flush();

    expect(state.getOptions("meridiem").map((o) => o.label)).toEqual([
      "AM",
      "PM",
    ]);
  });

  it("Intl 取不到 dayPeriod 时回退硬编码 AM / PM", () => {
    // 系统边界（Intl/CLDR）在测试环境里总能取到 dayPeriod，用假的 Intl 构造兜底：
    // 先返回哨兵值证明替换生效，再返回空数组走 `?? "AM"/"PM"`。
    let parts: Intl.DateTimeFormatPart[] = [{ type: "dayPeriod", value: "ZZ" }];
    vi.stubGlobal("Intl", {
      DateTimeFormat: class {
        formatToParts(): Intl.DateTimeFormatPart[] {
          return parts;
        }
      },
    });
    const { state } = mountState({ hourCycle: 12 });

    flush();

    expect(state.getOptions("meridiem").map((o) => o.label)).toEqual([
      "ZZ",
      "ZZ",
    ]);

    parts = [];
    flush();
    expect(state.getOptions("meridiem").map((o) => o.label)).toEqual([
      "AM",
      "PM",
    ]);
  });

  it("formatTime 缺省用内置格式化，提供时走自定义", () => {
    flush();
    expect(
      mountState({ value: new Date(2024, 0, 1, 9, 5) }).state.formatTime(
        new Date(2024, 0, 1, 9, 5),
      ),
    ).toBe("09:05");
    flush();
    expect(
      mountState({ formatTime: () => "CUSTOM" }).state.formatTime(new Date()),
    ).toBe("CUSTOM");
  });

  it("getUnitValue 无值返回 undefined，有值返回对应单位", () => {
    flush();
    expect(mountState().state.getUnitValue("hour")).toBeUndefined();
    const { state } = mountState({ value: new Date(2024, 0, 1, 15, 30, 45) });

    flush();

    expect(state.getUnitValue("hour")).toBe(15);
    flush();
    expect(state.getUnitValue("minute")).toBe(30);
    flush();
    expect(state.getUnitValue("second")).toBe(45);
  });

  it("getUnitLabel 返回单位名称", () => {
    flush();
    expect(mountState().state.getUnitLabel("hour")).toBe("Hour");
    flush();
    expect(mountState().state.getUnitLabel("meridiem")).toBe("AM/PM");
  });

  it("getUnitLabel 随 locale 本地化，非法 locale 回退英文", () => {
    flush();
    expect(mountState({ locale: "zh" }).state.getUnitLabel("hour")).toBe(
      "小时",
    );
    flush();
    expect(mountState({ locale: "zh" }).state.getUnitLabel("meridiem")).toBe(
      "AM/PM",
    );
    flush();
    expect(
      mountState({ locale: "not a locale" }).state.getUnitLabel("hour"),
    ).toBe("Hour");
  });

  it("placeholder 随 locale 本地化", () => {
    flush();
    expect(mountState({ locale: "zh" }).state.placeholder()).toBe("选择时间");
    flush();
    expect(mountState({ locale: "ja" }).state.placeholder()).toBe("時刻を選択");
    flush();
    expect(mountState({ locale: "xx" }).state.placeholder()).toBe(
      "Pick a time",
    );
  });

  it("activeUnit 可读写", () => {
    const { state } = mountState();

    flush();

    expect(state.activeUnit()).toBeUndefined();
    state.setActiveUnit("minute");
    flush();
    expect(state.activeUnit()).toBe("minute");
    state.setActiveUnit(undefined);
    flush();
    expect(state.activeUnit()).toBeUndefined();
  });
});

describe("createTimePickerState - 列注册表", () => {
  it("注册后可按单位取回元素", () => {
    const { state } = mountState();
    const element = document.createElement("div");

    state.registerColumn("hour", element);

    flush();

    expect(state.getColumnElement("hour")).toBe(element);
    flush();
    expect(state.getColumnElement("minute")).toBeUndefined();
  });

  it("注销只删除自己注册的那个元素，过期注销不影响新元素", () => {
    const { state } = mountState();
    const first = document.createElement("div");
    const second = document.createElement("div");

    const unregisterFirst = state.registerColumn("hour", first);
    const unregisterSecond = state.registerColumn("hour", second);

    unregisterFirst();
    flush();
    expect(state.getColumnElement("hour")).toBe(second);

    unregisterSecond();
    flush();
    expect(state.getColumnElement("hour")).toBeUndefined();
  });
});

describe("useTimePickerContext", () => {
  it("脱离 Provider 使用时抛错并带上组件名", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() =>
      render(() => {
        useTimePickerContext("TimePickerColumn");
        return <div />;
      }),
    ).toThrow("<TimePickerColumn> 必须渲染在 <TimePicker> 内部");

    spy.mockRestore();
  });
});

describe("createTimePickerState - 响应式默认值快照（回归）", () => {
  it("父级用 signal 传 defaultValue：初值生效，后续改 default 不覆盖本地时间", () => {
    const [defaultValue, setDefaultValue] = createSignal(
      new Date(2024, 0, 1, 9, 5),
    );
    const props = {
      get defaultValue() {
        return defaultValue();
      },
    } as TimePickerStateProps;
    const state = createTimePickerState(props);
    flush();

    expect(state.value()?.getHours()).toBe(9);
    expect(state.value()?.getMinutes()).toBe(5);

    state.setUnitValue("minute", 45, { reason: "option-press" });
    flush();
    expect(state.value()?.getMinutes()).toBe(45);

    setDefaultValue(new Date(2024, 0, 2, 20, 30));
    flush();

    expect(state.value()?.getDate()).toBe(1);
    expect(state.value()?.getHours()).toBe(9);
    expect(state.value()?.getMinutes()).toBe(45);
  });
});
