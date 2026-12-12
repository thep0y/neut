import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Accordion } from "~/components/accordion/Accordion/Accordion";
import { AccordionTrigger } from "~/components/accordion/AccordionTrigger/AccordionTrigger";
import { AccordionItem } from "~/components/accordion/AccordionItem/AccordionItem";

/**
 * AccordionTrigger：`h3 > button`（标题语义 + 按钮交互）。
 * 按钮上同时带 aria-controls/aria-expanded/data-open 等状态。
 */
function renderTrigger(
  itemProps: Parameters<typeof AccordionItem>[0] = { value: "a" },
  rootProps: Parameters<typeof Accordion>[0] = {},
) {
  const view = render(() => (
    <Accordion {...rootProps}>
      <AccordionItem {...itemProps}>
        <AccordionTrigger>标题</AccordionTrigger>
      </AccordionItem>
    </Accordion>
  ));
  const button = () =>
    view.container.querySelector<HTMLButtonElement>(
      "[data-accordion-trigger]",
    )!;
  const heading = () => button().closest("h3")!;
  return { ...view, button, heading };
}

describe("AccordionTrigger - 结构与 ARIA", () => {
  it("渲染 h3 内的 button，按钮可被 data 属性与 aria 定位", () => {
    const { button, heading } = renderTrigger();

    flush();

    expect(heading()).not.toBeNull();
    flush();
    expect(button().tagName).toBe("BUTTON");
    flush();
    expect(button().type).toBe("button");
    flush();
    expect(button().hasAttribute("data-accordion-trigger")).toBe(true);
    flush();
    expect(button()).toHaveAttribute("data-slot", "accordion-trigger");
    flush();
    expect(button().getAttribute("data-orientation")).toBe("vertical");
    flush();
    expect(button().textContent).toContain("标题");
  });

  it("根 Accordion disabled 让所有 trigger 禁用", () => {
    const { button } = renderTrigger({ value: "a" }, { disabled: true });

    flush();

    expect(button().disabled).toBe(true);
    flush();
    expect(button().getAttribute("aria-disabled")).toBe("true");
  });

  it("点击时回调 item 的 onOpenChange（传下一状态）", () => {
    const onOpenChange = vi.fn();
    const { button } = renderTrigger({ value: "a", onOpenChange });

    fireEvent.click(button());

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("aria-expanded 与 data-open 跟随打开状态", () => {
    const closed = renderTrigger();
    flush();
    expect(closed.button().getAttribute("aria-expanded")).toBe("false");
    flush();
    expect(closed.button().getAttribute("data-open")).toBeNull();
    expect(closed.button().getAttribute("data-closed")).toBe("");

    const opened = renderTrigger({ value: "a" }, { defaultValue: ["a"] });
    flush();
    expect(opened.button().getAttribute("aria-expanded")).toBe("true");
    flush();
    expect(opened.button().getAttribute("data-open")).toBe("");
  });

  it("aria-controls 指向内容区的 id且与 h3 上的 data 属性一致", () => {
    const { button, heading, container } = renderTrigger();

    flush();

    expect(button().id).toMatch(/^accordion-trigger-/);
    flush();
    expect(button().getAttribute("aria-controls")).toMatch(
      /^accordion-content-/,
    );
    flush();
    expect(heading().getAttribute("data-open")).toBeNull();
    flush();
    expect(
      container.querySelector('[data-slot="accordion-trigger-icon"]'),
    ).not.toBeNull();
  });

  it("禁用时按钮 disabled、aria-disabled 为 true、h3 带 data-disabled", () => {
    const { button, heading } = renderTrigger({ value: "a", disabled: true });

    flush();

    expect(button().disabled).toBe(true);
    flush();
    expect(button().getAttribute("aria-disabled")).toBe("true");
    flush();
    expect(heading().hasAttribute("data-disabled")).toBe(true);
  });
});

describe("AccordionTrigger - 交互", () => {
  it("点击展开，再点击收起（非受控）", () => {
    const { button } = renderTrigger();

    fireEvent.click(button());
    flush();
    expect(button().getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(button());
    flush();
    expect(button().getAttribute("aria-expanded")).toBe("false");
  });

  it("onValueChange 收到打开/关闭后的值数组", () => {
    const onValueChange = vi.fn();
    const { button } = renderTrigger({ value: "a" }, { onValueChange });

    fireEvent.click(button());
    flush();
    expect(onValueChange).toHaveBeenLastCalledWith(["a"]);

    fireEvent.click(button());
    flush();
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  /** rest 属性透传到 h3，真正的按钮在它内部 */
  const buttonIn = (element: HTMLElement) =>
    element.querySelector("button") as HTMLButtonElement;

  it("single 模式：打开另一项会关掉前一项", () => {
    const view = render(() => (
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger data-testid="t-a">A</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger data-testid="t-b">B</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const a = buttonIn(view.getByTestId("t-a"));
    const b = buttonIn(view.getByTestId("t-b"));

    fireEvent.click(a);
    flush();
    expect(a.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(b);
    flush();
    expect(b.getAttribute("aria-expanded")).toBe("true");
    flush();
    expect(a.getAttribute("aria-expanded")).toBe("false");
  });

  it("multiple 模式：可以同时打开多项", () => {
    const view = render(() => (
      <Accordion multiple>
        <AccordionItem value="a">
          <AccordionTrigger data-testid="t-a">A</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger data-testid="t-b">B</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const a = buttonIn(view.getByTestId("t-a"));
    const b = buttonIn(view.getByTestId("t-b"));

    fireEvent.click(a);
    fireEvent.click(b);

    flush();

    expect(a.getAttribute("aria-expanded")).toBe("true");
    flush();
    expect(b.getAttribute("aria-expanded")).toBe("true");
  });

  it("禁用的 item：点击不改变状态", () => {
    const onValueChange = vi.fn();
    const { button } = renderTrigger(
      { value: "a", disabled: true },
      { onValueChange },
    );

    // disabled 按钮不触发原生 click 默认行为，但监听器仍会收到事件
    fireEvent.click(button());

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
    flush();
    expect(button().getAttribute("aria-expanded")).toBe("false");
  });

  it("受控模式：只通知外部，自身状态由 value 决定", () => {
    const onValueChange = vi.fn();
    const { button } = renderTrigger(
      { value: "a" },
      {
        value: ["a"],
        onValueChange,
      },
    );

    fireEvent.click(button());

    flush();

    expect(onValueChange).toHaveBeenLastCalledWith([]);
    flush();
    expect(button().getAttribute("aria-expanded")).toBe("true");
  });

  it("受控 + multiple：把新值追加到已有数组", () => {
    const onValueChange = vi.fn();
    const view = render(() => (
      <Accordion multiple value={["a"]} onValueChange={onValueChange}>
        <AccordionItem value="a">
          <AccordionTrigger data-testid="t-a">A</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger data-testid="t-b">B</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));

    fireEvent.click(buttonIn(view.getByTestId("t-b")));

    flush();

    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"]);
  });

  it("受控 + 单选：打开新值时只保留新值", () => {
    const onValueChange = vi.fn();
    const view = render(() => (
      <Accordion value={["a"]} onValueChange={onValueChange}>
        <AccordionItem value="a">
          <AccordionTrigger data-testid="t-a">A</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger data-testid="t-b">B</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));

    fireEvent.click(buttonIn(view.getByTestId("t-b")));

    flush();

    expect(onValueChange).toHaveBeenLastCalledWith(["b"]);
  });

  it("multiple 非受控：再次点击已展开项会收起它", () => {
    const view = render(() => (
      <Accordion multiple>
        <AccordionItem value="a">
          <AccordionTrigger data-testid="t-a">A</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const a = buttonIn(view.getByTestId("t-a"));

    fireEvent.click(a);
    flush();
    expect(a.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(a);
    flush();
    expect(a.getAttribute("aria-expanded")).toBe("false");
  });

  it("传入自定义 children 与类名", () => {
    const { button } = renderTrigger();
    flush();
    expect(button().textContent).toContain("标题");

    const view = render(() => (
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger
            class={["my-trigger", { "is-bold": true }]}
            id="trig"
          >
            <span data-testid="custom">自定义</span>
          </AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const custom = view.container.querySelector<HTMLButtonElement>(
      "[data-accordion-trigger]",
    )!;

    flush();

    expect(custom.className).toContain("my-trigger");
    flush();
    expect(custom.className).toContain("is-bold");
    // 用户 id 让位给内部 triggerId，保证 content 的 aria-labelledby 有效；
    // 其余交互属性落在 button，而不是 h3。
    flush();
    expect(view.container.querySelector("h3")?.id).toBeFalsy();
    flush();
    expect(custom.id).toMatch(/^accordion-trigger-/);
    flush();
    expect(view.getByTestId("custom")).toBeInTheDocument();
  });

  it("nativeButton=false 时渲染可聚焦 span，并支持 Enter/Space", () => {
    const view = render(() => (
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger nativeButton={false} aria-label="展开">
            标题
          </AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const trigger = view.container.querySelector<HTMLElement>(
      "[data-accordion-trigger]",
    )!;

    flush();

    expect(trigger.tagName).toBe("SPAN");
    expect(trigger).toHaveAttribute("role", "button");
    expect(trigger).toHaveAttribute("tabindex", "0");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.keyDown(trigger, { key: "Enter" });
    flush();
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(trigger, { key: " " });
    flush();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("nativeButton=false 且 disabled 时不可聚焦、Enter 不切换", () => {
    const view = render(() => (
      <Accordion disabled>
        <AccordionItem value="a">
          <AccordionTrigger nativeButton={false} aria-label="展开">
            标题
          </AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const trigger = view.container.querySelector<HTMLElement>(
      "[data-accordion-trigger]",
    )!;

    flush();
    expect(trigger).toHaveAttribute("tabindex", "-1");
    expect(trigger).toHaveAttribute("aria-disabled", "true");

    fireEvent.keyDown(trigger, { key: "Enter" });
    flush();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("nativeButton=false 时用户 onKeyDown 可取消，其他键不切换", () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) =>
      event.key === "Enter" ? event.preventDefault() : undefined,
    );
    const view = render(() => (
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger nativeButton={false} onKeyDown={onKeyDown}>
            标题
          </AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const trigger = view.container.querySelector<HTMLElement>(
      "[data-accordion-trigger]",
    )!;

    fireEvent.keyDown(trigger, { key: "Enter" });
    flush();
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.keyDown(trigger, { key: "a" });
    flush();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onKeyDown).toHaveBeenCalledTimes(2);
  });

  it("原生 button 的 onKeyDown 只组合用户处理器，不重复切换", () => {
    const onKeyDown = vi.fn();
    const view = render(() => (
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger onKeyDown={onKeyDown}>标题</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const trigger = view.container.querySelector<HTMLElement>(
      "[data-accordion-trigger]",
    )!;

    fireEvent.keyDown(trigger, { key: "Enter" });
    flush();

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("aria-label 落在 button 上，读屏能读到触发器", () => {
    const view = render(() => (
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger aria-label="更多操作">标题</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const button = view.container.querySelector<HTMLButtonElement>(
      "[data-accordion-trigger]",
    )!;
    const heading = view.container.querySelector("h3")!;

    flush();

    expect(button).toHaveAccessibleName("更多操作");
    expect(heading).not.toHaveAttribute("aria-label");
  });

  it("受控 value 变化时状态跟着变", () => {
    const [value, setValue] = createSignal<("a" | "b")[]>(["a"]);
    const view = render(() => (
      <Accordion value={value()}>
        <AccordionItem value="a">
          <AccordionTrigger data-testid="t-a">A</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const a = buttonIn(view.getByTestId("t-a"));

    flush();

    expect(a.getAttribute("aria-expanded")).toBe("true");

    setValue([]);
    flush();
    expect(a.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("AccordionTrigger - 用户 onClick", () => {
  it("点击时先调用用户 onClick，再切换展开状态", () => {
    const onClick = vi.fn();
    const { container } = render(() => (
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger onClick={onClick}>标题</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const getButton = () =>
      container.querySelector<HTMLButtonElement>("[data-accordion-trigger]")!;

    flush();

    fireEvent.click(getButton());

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(getButton().getAttribute("data-open")).toBe("");
  });

  it("用户 preventDefault 时不切换", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const { container } = render(() => (
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger onClick={onClick}>标题</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ));
    const getButton = () =>
      container.querySelector<HTMLButtonElement>("[data-accordion-trigger]")!;

    flush();

    fireEvent.click(getButton());

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(getButton().getAttribute("data-open")).toBeNull();
  });
});
