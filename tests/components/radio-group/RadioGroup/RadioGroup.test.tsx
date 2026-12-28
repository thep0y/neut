import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { For, createSignal } from "solid-js";
import { flush } from "solid-js";
import { RadioGroup } from "~/components/radio-group/RadioGroup/RadioGroup";
import { useRadioGroupContext } from "~/components/radio-group/RadioGroup/RadioGroup.context";
import { RadioGroupItem } from "~/components/radio-group/RadioGroupItem/RadioGroupItem";

/** RadioGroup 根：radiogroup 容器 + 选中值/禁用/注册表 的 context */
function Probe() {
  const ctx = useRadioGroupContext("Probe");
  return (
    <div data-testid="probe">
      <span data-testid="value">{ctx.value() ?? "null"}</span>
      <span data-testid="disabled">{String(ctx.disabled())}</span>
      <button type="button" data-testid="set" onClick={() => ctx.setValue("b")}>
        设为 b
      </button>
    </div>
  );
}

function groupOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector('[data-slot="radio-group"]');
}

describe("RadioGroup - 结构", () => {
  it("item 重排后 tabStop 跟随 DOM 顺序", async () => {
    const [order, setOrder] = createSignal(["a", "b"]);
    const { container } = render(() => (
      <RadioGroup>
        <For each={order()}>{(value) => <RadioGroupItem value={value} />}</For>
      </RadioGroup>
    ));
    flush();

    const item = (value: string) =>
      container.querySelector<HTMLButtonElement>(
        `[data-slot="radio-group-item"][data-value="${value}"]`,
      );
    expect(item("a")!.tabIndex).toBe(0);

    setOrder(["b", "a"]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    flush();
    expect(
      [...container.querySelectorAll('[data-slot="radio-group-item"]')].map(
        (element) => element.getAttribute("data-value"),
      ),
    ).toEqual(["b", "a"]);

    expect(item("b")!.tabIndex).toBe(0);
    expect(item("a")!.tabIndex).toBe(-1);
  });

  it("渲染 role=radiogroup 的容器并带 data-slot", () => {
    const { container } = render(() => (
      <RadioGroup>
        <Probe />
      </RadioGroup>
    ));
    const group = groupOf(container);

    flush();

    expect(group?.tagName).toBe("DIV");
    flush();
    expect(group?.getAttribute("role")).toBe("radiogroup");
  });

  it("name + 选中值进入 FormData", () => {
    const { container } = render(() => (
      <form>
        <RadioGroup name="size" defaultValue="comfortable">
          <Probe />
        </RadioGroup>
      </form>
    ));

    const data = new FormData(container.querySelector("form")!);

    flush();

    expect(data.get("size")).toBe("comfortable");
  });

  it("未传 name 时不渲染隐藏表单字段", () => {
    const { container } = render(() => (
      <RadioGroup defaultValue="comfortable">
        <Probe />
      </RadioGroup>
    ));

    flush();

    expect(container.querySelector('input[type="hidden"]')).toBeNull();
  });

  it("合并类名、classList、style、dir 并透传其余属性", () => {
    const { container } = render(() => (
      <RadioGroup
        class={["my-group", { "is-inline": true }]}
        style={{ "row-gap": "4px" }}
        dir="rtl"
      >
        <Probe />
      </RadioGroup>
    ));
    const group = groupOf(container)!;

    flush();

    expect(group.className).toContain("grid");
    flush();
    expect(group.className).toContain("my-group");
    flush();
    expect(group.className).toContain("is-inline");
    flush();
    expect(group.style.rowGap).toBe("4px");
    flush();
    expect(group.getAttribute("dir")).toBe("rtl");
  });
});

describe("RadioGroup - 受控与非受控", () => {
  it("非受控：defaultValue 初始值，setValue 后更新", () => {
    const { getByTestId } = render(() => (
      <RadioGroup defaultValue="a">
        <Probe />
      </RadioGroup>
    ));

    flush();

    expect(getByTestId("value").textContent).toBe("a");

    getByTestId("set").click();

    flush();

    expect(getByTestId("value").textContent).toBe("b");
  });

  it("父级用 signal 传 defaultValue：初值生效，后续改 default 不覆盖本地选中项", () => {
    const [defaultValue, setDefaultValue] = createSignal("a");
    const { getByTestId } = render(() => (
      <RadioGroup defaultValue={defaultValue()}>
        <Probe />
      </RadioGroup>
    ));
    flush();
    expect(getByTestId("value").textContent).toBe("a");

    getByTestId("set").click();
    flush();
    expect(getByTestId("value").textContent).toBe("b");

    setDefaultValue("b");
    flush();
    setDefaultValue("a");
    flush();

    expect(getByTestId("value").textContent).toBe("b");
  });

  it("非受控：没有 defaultValue 时是 null", () => {
    const { getByTestId } = render(() => (
      <RadioGroup>
        <Probe />
      </RadioGroup>
    ));

    flush();

    expect(getByTestId("value").textContent).toBe("null");
  });

  it("onValueChange cancel 时不改值，且 reason=item-press", () => {
    const onValueChange = vi.fn((_value: string, details: any) =>
      details.cancel(),
    );
    render(() => (
      <RadioGroup onValueChange={onValueChange}>
        <Probe />
      </RadioGroup>
    ));
    flush();

    fireEvent.click(document.querySelector('[data-testid="set"]')!);
    flush();

    expect(document.querySelector('[data-testid="value"]')).toHaveTextContent(
      "null",
    );
    flush();
    expect(onValueChange.mock.calls[0][1].reason).toBe("item-press");
  });

  it("受控：只回调不改自身，外部回写后才变", () => {
    const onValueChange = vi.fn();
    const { getByTestId } = render(() => (
      <RadioGroup value="a" onValueChange={onValueChange}>
        <Probe />
      </RadioGroup>
    ));

    getByTestId("set").click();

    flush();

    expect(onValueChange).toHaveBeenCalledWith("b", expect.anything());
    flush();
    expect(getByTestId("value").textContent).toBe("a");
  });

  it("受控 value 为空串时视为没有选中项", () => {
    const { getByTestId } = render(() => (
      <RadioGroup value="">
        <Probe />
      </RadioGroup>
    ));

    flush();

    expect(getByTestId("value").textContent).toBe("");
  });

  it("没有 onValueChange 时也能切换", () => {
    const { getByTestId } = render(() => (
      <RadioGroup>
        <Probe />
      </RadioGroup>
    ));

    flush();

    expect(() => getByTestId("set").click()).not.toThrow();
    flush();
    expect(getByTestId("value").textContent).toBe("b");
  });
});

describe("RadioGroup - disabled", () => {
  it("未传或传 false 时为 false，传 true 时向下暴露 true", () => {
    flush();
    expect(
      render(() => (
        <RadioGroup>
          <Probe />
        </RadioGroup>
      )).getByTestId("disabled").textContent,
    ).toBe("false");

    flush();

    expect(
      render(() => (
        <RadioGroup disabled={false}>
          <Probe />
        </RadioGroup>
      )).getByTestId("disabled").textContent,
    ).toBe("false");

    flush();

    expect(
      render(() => (
        <RadioGroup disabled>
          <Probe />
        </RadioGroup>
      )).getByTestId("disabled").textContent,
    ).toBe("true");
  });
});

describe("RadioGroup - 注册表与聚焦", () => {
  it("registerItem 注册元素、注销后 focusItem 找不到目标（不报错）", () => {
    let ctx!: ReturnType<typeof useRadioGroupContext>;
    const Capture = () => {
      ctx = useRadioGroupContext("Capture");
      return null;
    };
    render(() => (
      <RadioGroup>
        <Capture />
      </RadioGroup>
    ));

    const element = document.createElement("button");
    const unregister = ctx.registerItem("x", element);
    ctx.focusItem("x");
    flush();
    expect(document.activeElement).not.toBe(element); // 未挂进 DOM，focus 无效但不应抛错

    flush();

    expect(() => unregister()).not.toThrow();
    flush();
    expect(() => ctx.focusItem("x")).not.toThrow();
  });

  it("重复注册同一个值时，旧元素的注销不会误删新元素", () => {
    let ctx!: ReturnType<typeof useRadioGroupContext>;
    const Capture = () => {
      ctx = useRadioGroupContext("Capture");
      return null;
    };
    render(() => (
      <RadioGroup>
        <Capture />
      </RadioGroup>
    ));

    const first = document.createElement("button");
    const second = document.createElement("button");
    const unregisterFirst = ctx.registerItem("dup", first);
    ctx.registerItem("dup", second);

    unregisterFirst();
    // 新元素仍应留在注册表里：用一个探针元素验证 focusItem 仍指向 second
    document.body.append(first, second);
    second.focus();
    second.blur();
    ctx.focusItem("dup");
    flush();
    expect(document.activeElement).toBe(second);
  });
});

describe("RadioGroup - 缺少 Provider", () => {
  it("子组件在 RadioGroup 之外使用时抛中文错误", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() => render(() => <Probe />)).toThrow(
      /<Probe> 必须渲染在 <RadioGroup> 内部/,
    );

    error.mockRestore();
  });
});

describe("RadioGroup - 表单 reset（回归）", () => {
  it("非受控 form.reset() 恢复 defaultValue 并同步隐藏字段", async () => {
    const view = render(() => (
      <form>
        <RadioGroup name="size" defaultValue="a">
          <RadioGroupItem value="a" />
          <RadioGroupItem value="b" />
        </RadioGroup>
      </form>
    ));
    flush();
    const form = view.container.querySelector("form")!;
    const items = Array.from(
      view.container.querySelectorAll<HTMLElement>('[role="radio"]'),
    );

    fireEvent.click(items[1]!);
    flush();
    expect(new FormData(form).get("size")).toBe("b");

    form.reset();
    await Promise.resolve();
    flush();

    expect(items[0]).toHaveAttribute("aria-checked", "true");
    expect(items[1]).toHaveAttribute("aria-checked", "false");
    expect(new FormData(form).get("size")).toBe("a");
  });

  it("受控 form.reset() 后保持外部受控值", async () => {
    const view = render(() => (
      <form>
        <RadioGroup name="size" value="b">
          <RadioGroupItem value="a" />
          <RadioGroupItem value="b" />
        </RadioGroup>
      </form>
    ));
    flush();
    const form = view.container.querySelector("form")!;

    form.reset();
    await Promise.resolve();
    flush();

    expect(view.container.querySelector('[data-value="b"]')).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(new FormData(form).get("size")).toBe("b");
  });
});
