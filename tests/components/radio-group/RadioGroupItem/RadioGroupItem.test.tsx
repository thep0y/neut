import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { RadioGroup } from "~/components/radio-group/RadioGroup/RadioGroup";
import { RadioGroupItem } from "~/components/radio-group/RadioGroupItem/RadioGroupItem";
import { Label } from "~/components/label/Label";

/**
 * RadioGroupItem：role=radio 的按钮。点击/Enter/Space 选中，
 * 方向键在当前 DOM 里的同组项之间循环并移动焦点。
 */
function renderGroup(
  props: Parameters<typeof RadioGroup>[0] = {},
  items = ["a", "b", "c"],
) {
  const view = render(() => (
    <RadioGroup {...props}>
      {items.map((value) => (
        <RadioGroupItem value={value} data-testid={`item-${value}`} />
      ))}
    </RadioGroup>
  ));
  const item = (value: string) =>
    view.container.querySelector<HTMLButtonElement>(
      `[data-slot="radio-group-item"][data-value="${value}"]`,
    )!;
  return { ...view, item };
}

describe("RadioGroupItem - 外部 Label", () => {
  it("Label for 指向 item id 时可选中", () => {
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem id="radio-b" value="b" />
        <Label for="radio-b">选项 B</Label>
      </RadioGroup>
    ));
    flush();

    fireEvent.click(view.container.querySelector('[data-slot="label"]')!);
    flush();

    expect(view.container.querySelector('[data-value="b"]')).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("外部 Label 的 id 会成为 item 的 aria-labelledby", () => {
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem id="radio-b" value="b" />
        <Label for="radio-b">选项 B</Label>
      </RadioGroup>
    ));
    const item = view.container.querySelector('[data-value="b"]')!;
    const label = view.container.querySelector('[data-slot="label"]')!;

    flush();

    expect(label.id).not.toBe("");
    expect(item).toHaveAttribute("aria-labelledby", label.id);
  });

  it("显式 aria-label / aria-labelledby 优先于外部 Label 自动关联", () => {
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" id="radio-a" aria-label="选项 A" />
        <Label for="radio-a">A 标签</Label>
        <RadioGroupItem
          value="b"
          id="radio-b"
          aria-label="选项 B"
          aria-labelledby="custom-label"
        />
        <Label for="radio-b">B 标签</Label>
      </RadioGroup>
    ));
    const itemA = view.container.querySelector('[data-value="a"]')!;
    const itemB = view.container.querySelector('[data-value="b"]')!;

    flush();

    expect(itemA).not.toHaveAttribute("aria-labelledby");
    expect(itemB).toHaveAttribute("aria-labelledby", "custom-label");
  });
});

describe("RadioGroupItem - 渲染", () => {
  it("渲染 role=radio 的 button，并带上 data 属性", () => {
    const { item } = renderGroup();
    const a = item("a");

    flush();

    expect(a.tagName).toBe("BUTTON");
    flush();
    expect(a.type).toBe("button");
    flush();
    expect(a.getAttribute("role")).toBe("radio");
    flush();
    expect(a.getAttribute("data-value")).toBe("a");
    flush();
    expect(a.getAttribute("aria-checked")).toBe("false");
  });

  it("选中项 aria-checked=true、带 data-checked 并渲染指示圆点", () => {
    const { item } = renderGroup({ value: "b" });

    flush();

    expect(item("b").getAttribute("aria-checked")).toBe("true");
    flush();
    expect(item("b").hasAttribute("data-checked")).toBe(true);
    flush();
    expect(
      item("b").querySelector('[data-slot="radio-group-indicator"]'),
    ).not.toBeNull();

    flush();

    expect(item("a").getAttribute("aria-checked")).toBe("false");
    flush();
    expect(item("a").hasAttribute("data-checked")).toBe(false);
    flush();
    expect(item("a")).toHaveAttribute("data-unchecked");
    flush();
    expect(
      item("a").querySelector('[data-slot="radio-group-indicator"]'),
    ).toBeNull();
  });

  it("选中态跟着 group 的值变化", () => {
    const { item } = renderGroup({ value: "a" });

    flush();

    expect(item("a").getAttribute("aria-checked")).toBe("true");
    flush();
    expect(item("b").getAttribute("aria-checked")).toBe("false");
  });

  it("合并类名/classList/style/dir 并透传其余属性", () => {
    const view = render(() => (
      <RadioGroup>
        <RadioGroupItem
          value="a"
          class={["my-radio", { "is-large": true }]}
          style={{ "margin-top": "2px" }}
          dir="rtl"
          aria-invalid="true"
          id="radio-a"
        />
      </RadioGroup>
    ));
    const element = view.container.querySelector<HTMLElement>(
      '[data-slot="radio-group-item"]',
    )!;

    flush();

    expect(element.className).toContain("rounded-full");
    flush();
    expect(element.className).toContain("my-radio");
    flush();
    expect(element.className).toContain("is-large");
    flush();
    expect(element.style.marginTop).toBe("2px");
    flush();
    expect(element.getAttribute("dir")).toBe("rtl");
    flush();
    expect(element.getAttribute("aria-invalid")).toBe("true");
    flush();
    expect(element.id).toBe("radio-a");
  });
});

describe("RadioGroupItem - 点击选中", () => {
  it("点击未选中项会把它设为当前值（非受控）", () => {
    const { item } = renderGroup({ defaultValue: "a" });

    item("c").click();

    flush();

    expect(item("c").getAttribute("aria-checked")).toBe("true");
    flush();
    expect(item("a").getAttribute("aria-checked")).toBe("false");
  });

  it("点击已选中项保持选中", () => {
    const { item } = renderGroup({ defaultValue: "a" });

    item("a").click();

    flush();

    expect(item("a").getAttribute("aria-checked")).toBe("true");
  });

  it("点击已选中项不重复触发 onValueChange", () => {
    const onValueChange = vi.fn();
    const { item } = renderGroup({ defaultValue: "a", onValueChange });

    item("a").click();
    flush();

    expect(item("a").getAttribute("aria-checked")).toBe("true");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("onValueChange 收到新值", () => {
    const onValueChange = vi.fn();
    const { item } = renderGroup({ defaultValue: "a", onValueChange });

    item("b").click();

    flush();

    expect(onValueChange).toHaveBeenCalledWith("b", expect.anything());
  });

  it("禁用项不响应点击", () => {
    const onValueChange = vi.fn();
    const view = render(() => (
      <RadioGroup defaultValue="a" onValueChange={onValueChange}>
        <RadioGroupItem value="b" disabled data-testid="item-b" />
      </RadioGroup>
    ));
    const b = view.getByTestId("item-b") as HTMLButtonElement;

    flush();

    expect(b.disabled).toBe(true);
    // 用 fireEvent（dispatchEvent）而不是 b.click()：禁用按钮不触发原生点击的默认行为，
    // 但监听器仍会收到事件——这样才能验证 select() 里的禁用守卫
    fireEvent.click(b);

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
    flush();
    expect(b.getAttribute("aria-checked")).toBe("false");
  });

  it("group 禁用时所有项都禁用（item 自身的 disabled 与 group 取或）", () => {
    const { item } = renderGroup({ disabled: true }, ["a", "b"]);

    flush();

    expect(item("a").disabled).toBe(true);
    flush();
    expect(item("b").disabled).toBe(true);
  });
});

describe("RadioGroupItem - 键盘", () => {
  it("Enter 与 Space 选中当前项并阻止默认行为", () => {
    const { item } = renderGroup({ defaultValue: "a" });

    flush();

    expect(fireEvent.keyDown(item("b"), { key: "Enter" })).toBe(false);
    flush();
    expect(item("b").getAttribute("aria-checked")).toBe("true");

    flush();

    expect(fireEvent.keyDown(item("c"), { key: " " })).toBe(false);
    flush();
    expect(item("c").getAttribute("aria-checked")).toBe("true");
  });

  it("ArrowDown / ArrowRight 移到下一项并把焦点跟过去", () => {
    const { item } = renderGroup({ defaultValue: "a" });
    const a = item("a");
    a.focus();

    flush();

    expect(fireEvent.keyDown(a, { key: "ArrowDown" })).toBe(false);

    flush();

    expect(item("b").getAttribute("aria-checked")).toBe("true");
    flush();
    expect(document.activeElement).toBe(item("b"));

    flush();

    expect(fireEvent.keyDown(item("a"), { key: "ArrowRight" })).toBe(false);
    flush();
    expect(item("b").getAttribute("aria-checked")).toBe("true");
  });

  it("ArrowUp / ArrowLeft 移到上一项", () => {
    const { item } = renderGroup({ defaultValue: "b" });

    fireEvent.keyDown(item("b"), { key: "ArrowUp" });
    flush();
    expect(item("a").getAttribute("aria-checked")).toBe("true");

    fireEvent.keyDown(item("a"), { key: "ArrowLeft" });
    flush();
    expect(item("c").getAttribute("aria-checked")).toBe("true");
  });

  it("在首尾之间循环", () => {
    const { item } = renderGroup({ defaultValue: "c" });

    fireEvent.keyDown(item("c"), { key: "ArrowDown" });
    flush();
    expect(item("a").getAttribute("aria-checked")).toBe("true");

    fireEvent.keyDown(item("a"), { key: "ArrowUp" });
    flush();
    expect(item("c").getAttribute("aria-checked")).toBe("true");
  });

  it("方向键跳过 disabled 项，且不会选中它", () => {
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" />
        <RadioGroupItem value="b" disabled />
        <RadioGroupItem value="c" />
      </RadioGroup>
    ));
    const item = (value: string) =>
      view.container.querySelector<HTMLButtonElement>(
        `[data-slot="radio-group-item"][data-value="${value}"]`,
      )!;
    const a = item("a");

    a.focus();
    fireEvent.keyDown(a, { key: "ArrowDown" });

    flush();

    expect(item("b").getAttribute("aria-checked")).toBe("false");
    flush();
    expect(item("c").getAttribute("aria-checked")).toBe("true");
    flush();
    expect(document.activeElement).toBe(item("c"));

    fireEvent.keyDown(item("c"), { key: "ArrowUp" });
    flush();
    expect(item("a").getAttribute("aria-checked")).toBe("true");
    flush();
    expect(document.activeElement).toBe(item("a"));
  });

  it("roving tabindex：只有选中项（或首个可用项）是可 Tab 的", () => {
    const { item } = renderGroup({ defaultValue: "b" });

    flush();

    expect(item("a").tabIndex).toBe(-1);
    flush();
    expect(item("b").tabIndex).toBe(0);
    flush();
    expect(item("c").tabIndex).toBe(-1);

    fireEvent.click(item("c"));

    flush();

    expect(item("a").tabIndex).toBe(-1);
    flush();
    expect(item("b").tabIndex).toBe(-1);
    flush();
    expect(item("c").tabIndex).toBe(0);
  });

  it("RTL 下左右方向键反向", () => {
    const view = render(() => (
      <RadioGroup dir="rtl" defaultValue="b">
        <RadioGroupItem value="a" />
        <RadioGroupItem value="b" />
        <RadioGroupItem value="c" />
      </RadioGroup>
    ));
    const item = (value: string) =>
      view.container.querySelector<HTMLButtonElement>(
        `[data-slot="radio-group-item"][data-value="${value}"]`,
      )!;

    fireEvent.keyDown(item("b"), { key: "ArrowRight" });
    flush();
    expect(item("a").getAttribute("aria-checked")).toBe("true");

    fireEvent.keyDown(item("b"), { key: "ArrowLeft" });
    flush();
    expect(item("c").getAttribute("aria-checked")).toBe("true");
  });

  it("显式 dir=ltr 时左右方向键按 LTR 映射", () => {
    const view = render(() => (
      <RadioGroup dir="ltr" defaultValue="b">
        <RadioGroupItem value="a" />
        <RadioGroupItem value="b" />
        <RadioGroupItem value="c" />
      </RadioGroup>
    ));
    const item = (value: string) =>
      view.container.querySelector<HTMLButtonElement>(
        `[data-slot="radio-group-item"][data-value="${value}"]`,
      )!;

    fireEvent.keyDown(item("b"), { key: "ArrowRight" });
    flush();
    expect(item("c").getAttribute("aria-checked")).toBe("true");
  });

  it("元素脱离 radiogroup 后更新 tabindex 不会抛错", async () => {
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" data-testid="orphan" />
        <RadioGroupItem value="b" />
      </RadioGroup>
    ));
    const orphan = view.getByTestId("orphan") as HTMLButtonElement;
    document.body.appendChild(orphan);

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="radio-group-item"][data-value="b"]',
      )!,
    );
    await Promise.resolve();

    flush();

    expect(orphan.tabIndex).toBe(-1);
  });

  it("DOM data-value 与 value 不一致时方向键从边界开始", () => {
    const view = render(() => (
      <RadioGroup>
        <RadioGroupItem value="ghost" data-value="a" />
        <RadioGroupItem value="a" />
        <RadioGroupItem value="b" />
      </RadioGroup>
    ));
    const ghost = view.container.querySelector<HTMLButtonElement>(
      '[data-slot="radio-group-item"][data-value="a"]',
    )!;
    const items = view.container.querySelectorAll<HTMLButtonElement>(
      '[data-slot="radio-group-item"]',
    );

    fireEvent.keyDown(ghost, { key: "ArrowDown" });
    flush();
    expect(items[1].getAttribute("aria-checked")).toBe("true");

    fireEvent.keyDown(ghost, { key: "ArrowUp" });
    flush();
    expect(items[2].getAttribute("aria-checked")).toBe("true");
  });

  it("Enter 走原生 click，用户 onClick 只触发一次", () => {
    const onClick = vi.fn();
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" />
        <RadioGroupItem value="b" onClick={onClick} />
      </RadioGroup>
    ));
    const b = view.container.querySelector<HTMLButtonElement>(
      '[data-slot="radio-group-item"][data-value="b"]',
    )!;

    fireEvent.keyDown(b, { key: "Enter" });

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(b.getAttribute("aria-checked")).toBe("true");
  });

  it("用户 onClick preventDefault 可取消选中", () => {
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" />
        <RadioGroupItem value="b" onClick={(event) => event.preventDefault()} />
      </RadioGroup>
    ));
    const b = view.container.querySelector<HTMLButtonElement>(
      '[data-slot="radio-group-item"][data-value="b"]',
    )!;

    fireEvent.click(b);
    flush();

    expect(b.getAttribute("aria-checked")).toBe("false");
  });

  it("用户 onKeyDown preventDefault 可取消 Enter 选中", () => {
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" />
        <RadioGroupItem
          value="b"
          onKeyDown={(event) => event.preventDefault()}
        />
      </RadioGroup>
    ));
    const b = view.container.querySelector<HTMLButtonElement>(
      '[data-slot="radio-group-item"][data-value="b"]',
    )!;

    fireEvent.keyDown(b, { key: "Enter" });
    flush();

    expect(b.getAttribute("aria-checked")).toBe("false");
  });

  it("方向键按 DOM 顺序排列，不受 value 大小影响", () => {
    const { item } = renderGroup({ defaultValue: "b" }, ["b", "a"]);

    fireEvent.keyDown(item("b"), { key: "ArrowDown" });

    flush();

    expect(item("a").getAttribute("aria-checked")).toBe("true");
  });

  it("禁用时方向键与 Enter 都不生效", () => {
    const { item } = renderGroup({ disabled: true, defaultValue: "a" }, [
      "a",
      "b",
    ]);

    flush();

    expect(fireEvent.keyDown(item("a"), { key: "ArrowDown" })).toBe(true);
    flush();
    expect(fireEvent.keyDown(item("a"), { key: "Enter" })).toBe(true);
    flush();
    expect(item("a").getAttribute("aria-checked")).toBe("true");
  });

  it("其它按键不处理（默认行为不被阻止）", () => {
    const { item } = renderGroup({ defaultValue: "a" });

    flush();

    expect(fireEvent.keyDown(item("a"), { key: "a" })).toBe(true);
  });

  it("找不到同组元素时方向键安全退出", () => {
    // 把 item 渲染到 radiogroup 之外的容器里：closest 取不到分组
    const view = render(() => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" data-testid="orphan" />
      </RadioGroup>
    ));
    const orphan = view.getByTestId("orphan") as HTMLButtonElement;
    document.body.appendChild(orphan); // 脱离 radiogroup 祖先

    flush();

    expect(() => fireEvent.keyDown(orphan, { key: "ArrowDown" })).not.toThrow();
    flush();
    expect(orphan.getAttribute("aria-checked")).toBe("true");
  });
});

describe("RadioGroupItem - 卸载", () => {
  it("卸载后不再响应（监听器与注册都清理）", () => {
    const onValueChange = vi.fn();
    const [show, setShow] = createSignal(true);
    const view = render(() => (
      <RadioGroup defaultValue="a" onValueChange={onValueChange}>
        {show() && <RadioGroupItem value="b" data-testid="item-b" />}
      </RadioGroup>
    ));
    const b = view.getByTestId("item-b") as HTMLButtonElement;

    setShow(false);

    flush();

    expect(() => b.click()).not.toThrow();
    flush();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
