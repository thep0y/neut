import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Checkbox } from "~/components/checkbox/Checkbox/Checkbox";
import { Label } from "~/components/label/Label";

/**
 * Checkbox 测试。
 *
 * 实现要点（决定了断言该怎么写）：
 * - 可见元素是 `role="checkbox"` 的 `<span>`，真正的 `<input type="checkbox">`
 *   是 `sr-only` + `inert`（只负责表单提交与可访问状态镜像，且不接收焦点）；
 * - `onCheckedChange` 是**自研回调**：收到的是新的 `boolean`，不是原生事件；
 * - `data-checked` / `data-disabled` 驱动样式。
 */
function renderCheckbox(
  props: {
    defaultChecked?: boolean;
    checked?: boolean;
    indeterminate?: boolean;
    onCheckedChange?: (checked: boolean, details: any) => void;
    disabled?: boolean;
    id?: string;
    name?: string;
    onKeyDown?: (event: KeyboardEvent) => void;
  } = {},
) {
  return render(() => (
    <Checkbox
      defaultChecked={props.defaultChecked}
      checked={props.checked}
      indeterminate={props.indeterminate}
      onCheckedChange={props.onCheckedChange}
      disabled={props.disabled}
      id={props.id}
      name={props.name}
      onKeyDown={props.onKeyDown}
    />
  ));
}

function box(): HTMLElement {
  return document.querySelector('[role="checkbox"]') as HTMLElement;
}

function hiddenInput(): HTMLInputElement {
  return document.querySelector("input[type='checkbox']") as HTMLInputElement;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Checkbox - 渲染与 ARIA", () => {
  it("可见元素是 role=checkbox", () => {
    renderCheckbox();

    flush();

    expect(box()).toHaveAttribute("role", "checkbox");
  });

  it("带 data-slot", () => {
    renderCheckbox();

    flush();

    expect(box()).toHaveAttribute("data-slot", "checkbox");
  });

  it("渲染 sr-only 的原生 checkbox 用于表单提交", () => {
    renderCheckbox({ name: "terms" });

    flush();

    expect(hiddenInput()).toHaveAttribute("type", "checkbox");
    flush();
    expect(hiddenInput()).toHaveAttribute("name", "terms");
    flush();
    expect(hiddenInput()).toHaveAttribute("inert");
    expect(hiddenInput()).not.toHaveAttribute("aria-hidden");
  });

  it("disabled 时移出 tab 序列", () => {
    renderCheckbox({ disabled: true });
    flush();
    expect(box()).toHaveAttribute("tabindex", "-1");
    expect(box()).toHaveAttribute("aria-disabled", "true");
  });

  it("可见元素可聚焦（tabindex=0）", () => {
    renderCheckbox();

    flush();

    expect(box()).toHaveAttribute("tabindex", "0");
  });

  it("默认未选中", () => {
    renderCheckbox();

    flush();

    expect(box()).toHaveAttribute("aria-checked", "false");
    // data-checked 现在是 presence 语义：未选中输出 data-unchecked。
    flush();
    expect(box()).not.toHaveAttribute("data-checked");
    flush();
    expect(box()).toHaveAttribute("data-unchecked");
  });

  it("defaultChecked 时初始选中", () => {
    renderCheckbox({ defaultChecked: true });

    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(box()).toHaveAttribute("data-checked");
    flush();
    expect(box()).not.toHaveAttribute("data-unchecked");
  });

  it("运行时传入 onClick 不会覆盖内部切换逻辑", () => {
    const onClick = vi.fn();
    const props = { onClick } as Record<string, unknown>;
    render(() => <Checkbox {...props} />);
    flush();

    fireEvent.click(box());
    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("indeterminate 映射为 aria-checked=mixed 与 input.indeterminate", () => {
    renderCheckbox({ indeterminate: true });

    flush();

    expect(box()).toHaveAttribute("aria-checked", "mixed");
    flush();
    expect(box()).toHaveAttribute("data-indeterminate");
    flush();
    expect(hiddenInput().indeterminate).toBe(true);
  });

  it("indeterminate 变化时同步到原生 input", () => {
    const [indeterminate, setIndeterminate] = createSignal(true);
    render(() => <Checkbox indeterminate={indeterminate()} />);

    flush();

    expect(hiddenInput().indeterminate).toBe(true);
    setIndeterminate(false);
    flush();
    expect(hiddenInput().indeterminate).toBe(false);
    flush();
    expect(box()).not.toHaveAttribute("data-indeterminate");
  });

  it("原生 input 的 checked 与可见状态保持一致", () => {
    renderCheckbox({ defaultChecked: true });

    flush();

    expect(hiddenInput().checked).toBe(true);
  });

  it("aria-labelledby 指向外部 label，而不是隐藏 input", () => {
    render(() => (
      <div>
        <label for="my-checkbox">接受条款</label>
        <Checkbox id="my-checkbox" />
      </div>
    ));

    const label = document.querySelector("label")!;
    const id = hiddenInput().getAttribute("id");
    flush();

    expect(id).toBe("my-checkbox");
    expect(label.id).toBeTruthy();
    expect(box()).toHaveAttribute("aria-labelledby", label.id);
    expect(box()).not.toHaveAttribute("aria-labelledby", "my-checkbox");
  });

  it("外部 label 已有 id 时直接复用，不覆盖", () => {
    render(() => (
      <div>
        <label id="terms-label" for="terms">
          接受条款
        </label>
        <Checkbox id="terms" />
      </div>
    ));

    flush();

    expect(document.querySelector("label")).toHaveAttribute(
      "id",
      "terms-label",
    );
    expect(box()).toHaveAttribute("aria-labelledby", "terms-label");
  });

  it("未显式传 id 时自动生成，且没有外部 label 时不输出自引用", () => {
    renderCheckbox();

    const id = hiddenInput().getAttribute("id");
    flush();
    expect(id).toBeTruthy();
    flush();
    expect(box()).not.toHaveAttribute("aria-labelledby");
  });

  it("传 aria-label 时不再输出自引用 aria-labelledby（否则名字会被清空）", () => {
    render(() => <Checkbox aria-label="Select all" />);

    flush();

    expect(box()).toHaveAttribute("aria-label", "Select all");
    flush();
    expect(box()).not.toHaveAttribute("aria-labelledby");
  });

  it("传 aria-labelledby 时保留调用方的关联", () => {
    render(() => (
      <div>
        <span id="external-label">Accept terms</span>
        <Checkbox aria-labelledby="external-label" />
      </div>
    ));

    flush();

    expect(box()).toHaveAttribute("aria-labelledby", "external-label");
  });

  it("调用方 onChange 会被执行，且不吞掉内部状态变更", () => {
    const onChange = vi.fn();
    render(() => <Checkbox onChange={onChange} aria-label="接受" />);

    fireEvent.click(box());
    flush();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(box()).toHaveAttribute("aria-checked", "true");
    expect(hiddenInput().checked).toBe(true);
  });

  it("不传 name 时隐藏 input 不参与表单提交", () => {
    renderCheckbox();

    flush();

    expect(hiddenInput()).not.toHaveAttribute("name");
  });
});

describe("Checkbox - 点击交互", () => {
  it("非受控：点击后切换为选中并回调新值", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ onCheckedChange });

    fireEvent.click(box());

    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("非受控：再次点击切回未选中", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ defaultChecked: true, onCheckedChange });

    fireEvent.click(box());

    flush();

    expect(box()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("点击后原生 input 的 checked 同步", () => {
    renderCheckbox();

    fireEvent.click(box());

    flush();

    expect(hiddenInput().checked).toBe(true);
  });

  it("存在 label[for] 时点击可见方块仍能切换（回归）", () => {
    const onCheckedChange = vi.fn();
    render(() => (
      <div>
        <Checkbox id="cb-with-label" onCheckedChange={onCheckedChange} />
        <label for="cb-with-label">Accept</label>
      </div>
    ));

    fireEvent.click(box());

    flush();

    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(box()).toHaveAttribute("aria-checked", "true");
  });

  it("label 包住可见方块时只转发一次，不重复 toggle（回归）", () => {
    const onCheckedChange = vi.fn();
    render(() => (
      <label for="cb-wrapped">
        <Checkbox id="cb-wrapped" onCheckedChange={onCheckedChange} />
        Wrapped label
      </label>
    ));

    fireEvent.click(box());

    flush();

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(box()).toHaveAttribute("aria-checked", "true");
  });

  it("点击关联 label 只切换一次", () => {
    const onCheckedChange = vi.fn();
    render(() => (
      <div>
        <Checkbox id="cb-label-click" onCheckedChange={onCheckedChange} />
        <label for="cb-label-click">Accept</label>
      </div>
    ));

    fireEvent.click(document.querySelector("label")!);

    flush();

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(box()).toHaveAttribute("aria-checked", "true");
  });

  it("受控：点击只回调，状态不变", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ checked: false, onCheckedChange });

    fireEvent.click(box());

    flush();

    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(box()).toHaveAttribute("aria-checked", "false");
  });

  it("受控：外部回写后 UI 跟随", async () => {
    const [checked, setChecked] = createSignal(false);
    render(() => <Checkbox checked={checked()} />);
    flush();
    expect(box()).toHaveAttribute("aria-checked", "false");

    setChecked(true);
    await Promise.resolve();

    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
  });

  it("受控 + label[for]：点击可见方块后外部回写生效（回归）", async () => {
    const [checked, setChecked] = createSignal(false);
    render(() => (
      <div>
        <Checkbox
          id="cb-controlled-label"
          checked={checked()}
          onCheckedChange={setChecked}
        />
        <label for="cb-controlled-label">Accept</label>
      </div>
    ));

    fireEvent.click(box());
    await Promise.resolve();

    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(hiddenInput().checked).toBe(true);
  });

  it("受控：外部回写后原生 input 也跟随", async () => {
    const [checked, setChecked] = createSignal(false);
    render(() => <Checkbox checked={checked()} />);

    setChecked(true);
    await Promise.resolve();

    flush();

    expect(hiddenInput().checked).toBe(true);
  });

  it("disabled 时点击不切换也不回调", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ disabled: true, onCheckedChange });

    fireEvent.click(box());

    flush();

    expect(onCheckedChange).not.toHaveBeenCalled();
    flush();
    expect(box()).toHaveAttribute("aria-checked", "false");
  });
});

describe("Checkbox - 受控拒绝", () => {
  it("父级不采纳 checked 时隐藏 input 复位，避免 FormData 误提交", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ checked: false, onCheckedChange });

    fireEvent.click(box());
    flush();

    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(box()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(hiddenInput().checked).toBe(false);
  });
});

describe("Checkbox - 事件详情", () => {
  it("回调收到 reason=input-change 与原生事件", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ onCheckedChange });
    fireEvent.click(box());
    flush();

    const details = onCheckedChange.mock.calls[0][1];
    expect(details.reason).toBe("input-change");
    expect(details.event).toBeInstanceOf(Event);
  });

  it("cancel() 阻止内部状态与 DOM 的翻转", () => {
    const onCheckedChange = vi.fn((_checked: boolean, details: any) =>
      details.cancel(),
    );
    renderCheckbox({ onCheckedChange });
    fireEvent.click(box());
    flush();

    expect(box()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(hiddenInput().checked).toBe(false);
  });
});

describe("Checkbox - 键盘", () => {
  it("Space 切换并回调", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ onCheckedChange });

    fireEvent.keyDown(box(), { key: " " });

    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("Enter 切换并回调", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ onCheckedChange });

    fireEvent.keyDown(box(), { key: "Enter" });

    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("其他按键不切换", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ onCheckedChange });

    fireEvent.keyDown(box(), { key: "a" });

    flush();

    expect(box()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("disabled 时 Space / Enter 都不切换", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ disabled: true, onCheckedChange });

    fireEvent.keyDown(box(), { key: " " });
    fireEvent.keyDown(box(), { key: "Enter" });

    flush();

    expect(box()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("用户 onKeyDown 先执行，preventDefault 可阻止内部切换", () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => {
      event.preventDefault();
    });
    const onCheckedChange = vi.fn();
    renderCheckbox({ onKeyDown, onCheckedChange });

    fireEvent.keyDown(box(), { key: " " });

    flush();

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    flush();
    expect(box()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("长按重复的 keydown 不会连续切换", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ onCheckedChange });

    fireEvent.keyDown(box(), { key: " ", repeat: true });

    flush();

    expect(box()).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});

describe("Checkbox - disabled 状态", () => {
  it("未 disabled 时不输出 aria-disabled 与 data-disabled", () => {
    renderCheckbox();

    flush();

    expect(box()).not.toHaveAttribute("aria-disabled");
    flush();
    expect(box()).not.toHaveAttribute("data-disabled");
  });

  it("disabled 时输出 aria-disabled=true 与 data-disabled", () => {
    renderCheckbox({ disabled: true });

    flush();

    expect(box()).toHaveAttribute("aria-disabled", "true");
    flush();
    expect(box()).toHaveAttribute("data-disabled", "true");
  });

  it("disabled 时原生 input 也禁用", () => {
    renderCheckbox({ disabled: true });

    flush();

    expect(hiddenInput()).toBeDisabled();
  });
});

describe("Checkbox - 透传与样式", () => {
  it("自定义 class 被合并", () => {
    render(() => <Checkbox class="my-checkbox" />);

    flush();

    expect(box()).toHaveClass("my-checkbox");
  });

  it("classList 生效", () => {
    render(() => <Checkbox class={{ extra: true, missing: false }} />);

    flush();

    expect(box()).toHaveClass("extra");
    flush();
    expect(box()).not.toHaveClass("missing");
  });

  it("其余属性透传到可见元素", () => {
    render(() => <Checkbox data-testid="probe" aria-label="接受" />);

    flush();

    expect(box()).toHaveAttribute("data-testid", "probe");
    flush();
    expect(box()).toHaveAttribute("aria-label", "接受");
  });

  it("children 被类型有意禁用（Omit），不渲染任何文本", () => {
    // CheckboxProps 是 `Omit<..., "children" | "onClick">`：标签文字由外部
    // `<label>` 承载，组件自身只渲染可视方块 + sr-only input。
    render(() => <Checkbox />);

    flush();

    expect(box()).toHaveTextContent("");
  });
});

describe("Checkbox - 隐藏 input 的 change（回归）", () => {
  it("input 的 change 事件把状态回写（表单语义的落点）", () => {
    // 隐藏 input 是表单语义与 `<label for>` 原生转发的落点；
    // jsdom 的程序化 click() 不会自动派发 change，这里显式派发来验证回写链路
    const onCheckedChange = vi.fn();
    render(() => <Checkbox id="cb-change" onCheckedChange={onCheckedChange} />);
    const input = document.querySelector(
      "input[type='checkbox']",
    ) as HTMLInputElement;

    input.checked = true;
    fireEvent.change(input);

    flush();

    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(
      document
        .querySelector('[data-slot="checkbox"]')
        ?.getAttribute("aria-checked"),
    ).toBe("true");
  });

  it("change 到相同值也如实同步状态", () => {
    render(() => <Checkbox id="cb-same" defaultChecked />);
    const input = document.querySelector(
      "input[type='checkbox']",
    ) as HTMLInputElement;

    fireEvent.change(input);

    flush();

    expect(
      document
        .querySelector('[data-slot="checkbox"]')
        ?.getAttribute("aria-checked"),
    ).toBe("true");
  });
});

describe("Checkbox - 隐藏 input 自身收到点击（回归）", () => {
  it("直接点隐藏 input 只翻转一次，不被 span 再代理一遍", () => {
    // span 的 onClick 会把点击"代理"给隐藏 input；而 `<label for>` 的原生转发
    // 产生的点击 target 就是 input 本身，冒泡到 span 时若再代理一次，
    // 同一个 input 会被点两遍、状态翻回原值（onCheckedChange 也会触发两次）
    const onCheckedChange = vi.fn();
    render(() => <Checkbox id="cb-direct" onCheckedChange={onCheckedChange} />);

    fireEvent.click(document.querySelector("input[type='checkbox']")!);

    flush();

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    flush();
    expect(
      (document.querySelector("input[type='checkbox']") as HTMLInputElement)
        .checked,
    ).toBe(true);
  });
});

describe("Checkbox - 隐藏 input 在 disabled 下仍会收到 change（回归）", () => {
  it("disabled 时直接派发原生 change 不会回写状态、也不回调", () => {
    // `change` 不在 Solid 的事件委托名单里（委托只覆盖 click/input/keydown 等），
    // 所以隐藏 input 的 onCheckedChange 是直接 addEventListener；即便元素 disabled，
    // 直接派发 change 依然会进入处理器，`if (local.disabled) return` 这一侧可达。
    const onCheckedChange = vi.fn();
    renderCheckbox({ disabled: true, onCheckedChange });

    const input = hiddenInput();
    input.checked = true;
    fireEvent.change(input);

    flush();

    expect(onCheckedChange).not.toHaveBeenCalled();
    flush();
    expect(box()).toHaveAttribute("aria-checked", "false");
  });

  it("对照：非 disabled 时同一个 change 会回写状态", () => {
    const onCheckedChange = vi.fn();
    renderCheckbox({ onCheckedChange });

    const input = hiddenInput();
    input.checked = true;
    fireEvent.change(input);

    flush();

    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(box()).toHaveAttribute("aria-checked", "true");
  });
});

describe("Checkbox - 表单 reset、事件取消与焦点（回归）", () => {
  it("非受控 form.reset() 恢复 defaultChecked 并同步可见状态", async () => {
    const view = render(() => (
      <form>
        <Checkbox id="cb-reset" name="cb" defaultChecked />
      </form>
    ));
    const form = view.container.querySelector("form")!;

    fireEvent.click(box());
    flush();
    expect(box()).toHaveAttribute("aria-checked", "false");

    form.reset();
    await Promise.resolve();
    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    expect(hiddenInput().checked).toBe(true);
    expect(new FormData(form).get("cb")).toBe("on");
  });

  it("受控 form.reset() 后把原生 input 拉回受控值", async () => {
    const view = render(() => (
      <form>
        <Checkbox checked />
      </form>
    ));
    const form = view.container.querySelector("form")!;

    form.reset();
    await Promise.resolve();
    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    expect(hiddenInput().checked).toBe(true);
  });

  it("用户 onChange preventDefault 时不切换并复位原生 input", () => {
    const onChange = vi.fn((event: Event) => event.preventDefault());
    render(() => <Checkbox onChange={onChange} aria-label="接受" />);

    const input = hiddenInput();
    input.checked = true;
    fireEvent(input, new Event("change", { bubbles: true, cancelable: true }));
    flush();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(box()).toHaveAttribute("aria-checked", "false");
    expect(hiddenInput().checked).toBe(false);
  });

  it("点击外部 label 切换后焦点进入可见 checkbox", () => {
    const view = render(() => (
      <>
        <Label for="cb-focus">接受</Label>
        <Checkbox id="cb-focus" />
      </>
    ));

    fireEvent.click(view.container.querySelector("label")!);
    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(box());
  });
});

describe("Checkbox - 响应式默认值快照（回归）", () => {
  it("父级用 signal 传 defaultChecked：初值生效，后续改 default 不覆盖本地勾选状态", () => {
    const [defaultChecked, setDefaultChecked] = createSignal(true);
    render(() => <Checkbox defaultChecked={defaultChecked()} />);
    flush();

    expect(box()).toHaveAttribute("aria-checked", "true");

    fireEvent.click(box());
    flush();
    expect(box()).toHaveAttribute("aria-checked", "false");

    setDefaultChecked(false);
    flush();
    setDefaultChecked(true);
    flush();

    expect(box()).toHaveAttribute("aria-checked", "false");
    expect(hiddenInput().checked).toBe(false);
  });
});
