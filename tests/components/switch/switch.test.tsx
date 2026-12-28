import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Switch } from "~/components/switch/Switch";

/**
 * Switch 测试。
 *
 * 与 Checkbox 同族：可见 `role="switch"` 的 `<span>` + sr-only `<input type="checkbox">` 镜像，
 * `data-checked` 驱动滑块位移。差异是回调名为 `onCheckedChange`、且有 `size` 变体。
 */
function renderSwitch(
  props: {
    defaultChecked?: boolean;
    checked?: boolean;
    onCheckedChange?: (checked: boolean, details: any) => void;
    disabled?: boolean;
    size?: "sm" | "md";
    id?: string;
    name?: string;
    value?: string;
    onKeyDown?: (event: KeyboardEvent) => void;
    onClick?: (event: MouseEvent) => void;
    onChange?: (event: Event) => void;
  } = {},
) {
  return render(() => (
    <Switch
      defaultChecked={props.defaultChecked}
      checked={props.checked}
      onCheckedChange={props.onCheckedChange}
      disabled={props.disabled}
      size={props.size ?? "md"}
      id={props.id}
      name={props.name}
      value={props.value}
      onKeyDown={props.onKeyDown}
      onClick={props.onClick}
      onChange={props.onChange}
    />
  ));
}

function sw(): HTMLElement {
  return document.querySelector('[data-slot="switch"]') as HTMLElement;
}

function thumb(): HTMLElement {
  return document.querySelector('[data-slot="switch-thumb"]') as HTMLElement;
}

function hiddenInput(): HTMLInputElement {
  return document.querySelector("input[type='checkbox']") as HTMLInputElement;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Switch - 渲染与 ARIA", () => {
  it("可见元素是 role=switch", () => {
    renderSwitch();

    flush();

    expect(sw()).toHaveAttribute("role", "switch");
  });

  it("带 data-slot", () => {
    renderSwitch();

    flush();

    expect(sw()).toHaveAttribute("data-slot", "switch");
  });

  it("默认 size 为 md", () => {
    renderSwitch();

    flush();

    expect(sw()).toHaveAttribute("data-size", "md");
  });

  it("size 显式 undefined 时仍按 md", () => {
    renderSwitch({ size: undefined });
    flush();

    expect(sw()).toHaveAttribute("data-size", "md");
  });

  it("size 可覆盖为 sm", () => {
    renderSwitch({ size: "sm" });

    flush();

    expect(sw()).toHaveAttribute("data-size", "sm");
  });

  it("name/value 进入 FormData，且不落到可见 span 上", () => {
    const { container } = render(() => (
      <form>
        <Switch name="notifications" value="enabled" defaultChecked />
      </form>
    ));
    const form = container.querySelector("form")!;
    const data = new FormData(form);

    flush();

    expect(data.get("notifications")).toBe("enabled");
    flush();
    expect(sw()).not.toHaveAttribute("name");
    flush();
    expect(sw()).not.toHaveAttribute("value");
  });

  it("disabled 时移出 tab 序列", () => {
    renderSwitch({ disabled: true });
    flush();
    expect(sw()).toHaveAttribute("tabindex", "-1");
    expect(sw()).toHaveAttribute("aria-disabled", "true");
  });

  it("可聚焦（tabindex=0）", () => {
    renderSwitch();

    flush();

    expect(sw()).toHaveAttribute("tabindex", "0");
  });

  it("默认未打开", () => {
    renderSwitch();

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(sw()).not.toHaveAttribute("data-checked");
    flush();
    expect(sw()).toHaveAttribute("data-unchecked");
  });

  it("defaultChecked 时初始打开", () => {
    renderSwitch({ defaultChecked: true });

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(sw()).toHaveAttribute("data-checked");
  });

  it("滑块也镜像 data-checked（驱动位移动画）", () => {
    renderSwitch({ defaultChecked: true });

    flush();

    expect(thumb()).toHaveAttribute("data-checked");
  });

  it("渲染 sr-only 的原生 checkbox", () => {
    renderSwitch();

    flush();

    expect(hiddenInput()).toHaveAttribute("type", "checkbox");
    flush();
    expect(hiddenInput()).toHaveAttribute("aria-hidden", "true");
    flush();
    expect(hiddenInput()).toHaveAttribute("tabindex", "-1");
  });

  it("原生 input 的 checked 与可见状态同步", () => {
    renderSwitch({ defaultChecked: true });

    flush();

    expect(hiddenInput().checked).toBe(true);
  });

  it("id 透传到原生 input", () => {
    renderSwitch({ id: "my-switch" });

    flush();

    expect(hiddenInput()).toHaveAttribute("id", "my-switch");
  });
});

describe("Switch - 点击交互", () => {
  it("非受控：点击后打开并回调 true", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ onCheckedChange });

    fireEvent.click(sw());

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("非受控：再次点击关闭并回调 false", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ defaultChecked: true, onCheckedChange });

    fireEvent.click(sw());

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("点击后滑块镜像状态", () => {
    renderSwitch();

    fireEvent.click(sw());

    flush();

    expect(thumb()).toHaveAttribute("data-checked");
  });

  it("点击后原生 input 同步", () => {
    renderSwitch();

    fireEvent.click(sw());

    flush();

    expect(hiddenInput().checked).toBe(true);
  });

  it("受控：点击时内部信号被写回外部值，UI 保持外部状态", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ checked: false, onCheckedChange });

    fireEvent.click(sw());

    // 回调收到取反后的新值
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    // UI 仍由 props.checked 决定
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "false");
  });

  it("受控：外部回写后 UI 与原生 input 跟随", async () => {
    const [checked, setChecked] = createSignal(false);
    render(() => <Switch checked={checked()} />);
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "false");

    setChecked(true);
    await Promise.resolve();

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(hiddenInput().checked).toBe(true);
  });

  it("disabled 时点击不切换也不回调", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ disabled: true, onCheckedChange });

    fireEvent.click(sw());

    flush();

    expect(onCheckedChange).not.toHaveBeenCalled();
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "false");
  });
});

describe("Switch - disabled 状态", () => {
  it("未 disabled 时 data-disabled 为 undefined", () => {
    renderSwitch();

    flush();

    expect(sw()).not.toHaveAttribute("data-disabled");
  });

  it("disabled 时 data-disabled 存在", () => {
    renderSwitch({ disabled: true });

    flush();

    expect(sw()).toHaveAttribute("data-disabled", "");
  });

  it("disabled 时原生 input 也禁用", () => {
    renderSwitch({ disabled: true });

    flush();

    expect(hiddenInput()).toBeDisabled();
  });

  it("[回归] disabled 时受控模式同样不回调", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ disabled: true, checked: false, onCheckedChange });

    fireEvent.click(sw());

    flush();

    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("disabled 时暴露 aria-disabled", () => {
    renderSwitch({ disabled: true });

    flush();

    expect(sw()).toHaveAttribute("aria-disabled", "true");
  });

  it("未 disabled 时不带 aria-disabled", () => {
    renderSwitch();

    flush();

    expect(sw()).not.toHaveAttribute("aria-disabled");
  });
});

describe("Switch - 用户事件串联", () => {
  it("用户 onClick 先执行，内部仍会切换", () => {
    const onClick = vi.fn();
    renderSwitch({ onClick });

    fireEvent.click(sw());
    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "true");
  });

  it("用户 onClick preventDefault 时内部不切换", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    renderSwitch({ onClick });

    fireEvent.click(sw());
    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "false");
  });
});

describe("Switch - 事件详情", () => {
  it("cancel() 阻止状态翻转", () => {
    const onCheckedChange = vi.fn((_checked: boolean, details: any) =>
      details.cancel(),
    );
    renderSwitch({ onCheckedChange });
    fireEvent.click(sw());
    flush();

    expect(sw()).toHaveAttribute("aria-checked", "false");
  });

  it("点击 reason=press，键盘 reason=keyboard", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ onCheckedChange });
    fireEvent.click(sw());
    flush();
    expect(onCheckedChange.mock.calls[0][1].reason).toBe("press");

    onCheckedChange.mockClear();
    fireEvent.keyDown(sw(), { key: " " });
    flush();
    expect(onCheckedChange.mock.calls[0][1].reason).toBe("keyboard");
  });
});

describe("Switch - 键盘", () => {
  it("Space 切换并回调", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ onCheckedChange });

    fireEvent.keyDown(sw(), { key: " " });

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("Enter 切换并回调", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ onCheckedChange });

    fireEvent.keyDown(sw(), { key: "Enter" });

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("其他按键不切换", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ onCheckedChange });

    fireEvent.keyDown(sw(), { key: "a" });

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("disabled 时 Space / Enter 都不切换", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ disabled: true, onCheckedChange });

    fireEvent.keyDown(sw(), { key: " " });
    fireEvent.keyDown(sw(), { key: "Enter" });

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("用户 onKeyDown 先执行，preventDefault 可阻止内部切换", () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => {
      event.preventDefault();
    });
    renderSwitch({ onKeyDown });

    fireEvent.keyDown(sw(), { key: " " });

    flush();

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "false");
  });

  it("长按重复的 keydown 不会连续切换", () => {
    renderSwitch();

    fireEvent.keyDown(sw(), { key: " ", repeat: true });

    flush();

    expect(sw()).toHaveAttribute("aria-checked", "false");
  });
});

describe("Switch - 透传与样式", () => {
  it("自定义 class 被合并", () => {
    render(() => <Switch class="my-switch" />);

    flush();

    expect(sw()).toHaveClass("my-switch");
  });

  it("[回归] classList 生效", () => {
    render(() => <Switch class={{ extra: true, missing: false }} />);

    flush();

    expect(sw()).toHaveClass("extra");
    flush();
    expect(sw()).not.toHaveClass("missing");
  });

  it("其余属性透传到可见元素", () => {
    render(() => <Switch data-testid="probe" aria-label="开启" />);

    flush();

    expect(sw()).toHaveAttribute("data-testid", "probe");
    flush();
    expect(sw()).toHaveAttribute("aria-label", "开启");
  });
});

describe("Switch - 原生表单与可访问名（回归）", () => {
  it("点击 label[for] 经隐藏 input 切换并回调", () => {
    const onCheckedChange = vi.fn();
    render(() => (
      <div>
        <Switch id="wifi" name="wifi" onCheckedChange={onCheckedChange} />
        <label for="wifi">Wifi</label>
      </div>
    ));

    fireEvent.click(document.querySelector("label")!);
    flush();

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(sw());
    flush();
    expect(hiddenInput().checked).toBe(true);
  });

  it("label[for] 点击被 cancel 时把原生 input 复位到模型值", () => {
    const onCheckedChange = vi.fn((_checked, details) => details.cancel());
    render(() => (
      <div>
        <Switch
          id="wifi-cancel"
          checked={false}
          onCheckedChange={onCheckedChange}
        />
        <label for="wifi-cancel">Wifi</label>
      </div>
    ));

    fireEvent.click(document.querySelector("label")!);
    flush();

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(hiddenInput().checked).toBe(false);
  });

  it("aria-labelledby 指向外部 label，而不是隐藏 input", () => {
    render(() => (
      <div>
        <label for="wifi-name">Wifi</label>
        <Switch id="wifi-name" />
      </div>
    ));
    const label = document.querySelector("label")!;

    flush();

    expect(hiddenInput()).toHaveAttribute("id", "wifi-name");
    expect(label.id).toBeTruthy();
    expect(sw()).toHaveAttribute("aria-labelledby", label.id);
    expect(sw()).not.toHaveAttribute("aria-labelledby", "wifi-name");
  });

  it("外部 label 已有 id 时直接复用", () => {
    render(() => (
      <div>
        <label id="wifi-label" for="wifi">
          Wifi
        </label>
        <Switch id="wifi" />
      </div>
    ));

    flush();

    expect(sw()).toHaveAttribute("aria-labelledby", "wifi-label");
  });

  it("未传 id 时自动生成 id，且没有外部 label 时不输出自引用", () => {
    renderSwitch();

    flush();

    expect(hiddenInput().id).toBeTruthy();
    expect(sw()).not.toHaveAttribute("aria-labelledby");
  });

  it("显式 aria-label 时不输出自引用 aria-labelledby", () => {
    render(() => <Switch id="wifi-label" aria-label="Wifi" />);

    flush();

    expect(sw()).not.toHaveAttribute("aria-labelledby");
    flush();
    expect(sw()).toHaveAttribute("aria-label", "Wifi");
  });

  it("受控 + label[for]：点击只回调，外部回写后 UI 跟随", async () => {
    const [checked, setChecked] = createSignal(false);
    render(() => (
      <div>
        <Switch
          id="wifi-controlled"
          checked={checked()}
          onCheckedChange={setChecked}
        />
        <label for="wifi-controlled">Wifi</label>
      </div>
    ));

    fireEvent.click(document.querySelector("label")!);
    await Promise.resolve();
    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(hiddenInput().checked).toBe(true);
  });
});

describe("Switch - 隐藏 input 的边界", () => {
  it("disabled 时原生 change 不回调", () => {
    const onCheckedChange = vi.fn();
    renderSwitch({ disabled: true, onCheckedChange });
    flush();

    hiddenInput().checked = true;
    fireEvent.change(hiddenInput());
    flush();

    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});

describe("Switch - 表单 reset 与事件接线（回归）", () => {
  it("用户 onChange 在鼠标、键盘与 label 点击时都会触发", () => {
    const onChange = vi.fn();
    render(() => (
      <div>
        <Switch id="sw-events" onChange={onChange} />
        <label for="sw-events">Wifi</label>
      </div>
    ));

    fireEvent.click(sw());
    flush();
    expect(onChange).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(sw(), { key: " " });
    flush();
    expect(onChange).toHaveBeenCalledTimes(2);

    fireEvent.click(document.querySelector("label")!);
    flush();
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("用户 onChange preventDefault 时不切换并复位原生 input", () => {
    const onChange = vi.fn((event: Event) => event.preventDefault());
    renderSwitch({ onChange });

    const input = hiddenInput();
    input.checked = true;
    fireEvent(input, new Event("change", { bubbles: true, cancelable: true }));
    flush();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(sw()).toHaveAttribute("aria-checked", "false");
    expect(hiddenInput().checked).toBe(false);
  });

  it("键盘 Enter 激活也会调用用户 onClick 并切换", () => {
    const onClick = vi.fn();
    renderSwitch({ onClick });

    fireEvent.keyDown(sw(), { key: "Enter" });
    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(sw()).toHaveAttribute("aria-checked", "true");
  });

  it("非受控 form.reset() 恢复 defaultChecked 并同步可见状态", async () => {
    const view = render(() => (
      <form>
        <Switch id="sw-reset" name="sw" defaultChecked />
      </form>
    ));
    const form = view.container.querySelector("form")!;

    fireEvent.click(sw());
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "false");

    form.reset();
    await Promise.resolve();
    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");
    expect(hiddenInput().checked).toBe(true);
    expect(new FormData(form).get("sw")).toBe("on");
  });

  it("受控 form.reset() 后把原生 input 拉回受控值", async () => {
    const view = render(() => (
      <form>
        <Switch checked />
      </form>
    ));
    const form = view.container.querySelector("form")!;

    form.reset();
    await Promise.resolve();
    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");
    expect(hiddenInput().checked).toBe(true);
  });
});

describe("Switch - 响应式默认值快照（回归）", () => {
  it("父级用 signal 传 defaultChecked：初值生效，后续改 default 不覆盖本地勾选状态", () => {
    const [defaultChecked, setDefaultChecked] = createSignal(true);
    render(() => <Switch defaultChecked={defaultChecked()} />);
    flush();

    expect(sw()).toHaveAttribute("aria-checked", "true");

    fireEvent.click(sw());
    flush();
    expect(sw()).toHaveAttribute("aria-checked", "false");

    setDefaultChecked(false);
    flush();
    setDefaultChecked(true);
    flush();

    expect(sw()).toHaveAttribute("aria-checked", "false");
    expect(hiddenInput().checked).toBe(false);
  });
});
