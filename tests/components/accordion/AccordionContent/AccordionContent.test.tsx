import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Accordion } from "~/components/accordion/Accordion/Accordion";
import { AccordionContent } from "~/components/accordion/AccordionContent/AccordionContent";
import { AccordionItem } from "~/components/accordion/AccordionItem/AccordionItem";
import { AccordionTrigger } from "~/components/accordion/AccordionTrigger/AccordionTrigger";

/**
 * AccordionContent：关闭时**卸载**（`Show`），展开后测量真实高度写入
 * `--accordion-panel-height`，并在收起动画结束后把挂载态复位。
 */
function renderContent(
  itemProps: Parameters<typeof AccordionItem>[0] = { value: "a" },
  rootProps: Parameters<typeof Accordion>[0] = {},
) {
  const view = render(() => (
    <Accordion {...rootProps}>
      <AccordionItem {...itemProps}>
        <AccordionTrigger>标题</AccordionTrigger>
        <AccordionContent class={["my-content", { "is-open": true }]}>
          <p data-testid="body">内容</p>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ));
  const panel = () =>
    view.container.querySelector<HTMLElement>(
      '[data-slot="accordion-content"]',
    );
  return { ...view, panel };
}

/** 模拟收起动画结束事件 */
function endCollapseAnimation(element: HTMLElement) {
  const event = new Event("animationend", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "animationName", { value: "accordion-up" });
  fireEvent(element, event);
}

describe("AccordionContent - 挂载与卸载", () => {
  it("初始关闭时不渲染内容", () => {
    const { panel } = renderContent();

    flush();

    expect(panel()).toBeNull();
  });

  it("defaultValue 打开时渲染，并带上 ARIA 关联与状态", () => {
    const { panel } = renderContent({ value: "a" }, { defaultValue: ["a"] });
    const element = panel()!;

    flush();

    expect(element).not.toBeNull();
    flush();
    expect(element.getAttribute("role")).toBe("region");
    flush();
    expect(element.getAttribute("aria-labelledby")).toMatch(
      /^accordion-trigger-/,
    );
    flush();
    expect(element.id).toMatch(/^accordion-content-/);
    flush();
    expect(element.getAttribute("data-open")).toBe("true");
    flush();
    expect(element.getAttribute("data-orientation")).toBe("vertical");
  });

  it("keepMounted 时初始就挂在 DOM 里并带 hidden", () => {
    const { panel } = renderContent({ value: "a" }, { keepMounted: true });

    flush();

    expect(panel()).not.toBeNull();
    flush();
    expect(panel()).toHaveAttribute("hidden");
    flush();
    expect(panel()).toHaveAttribute("data-open", "false");
  });

  it("hiddenUntilFound 时关闭态用 hidden=until-found", () => {
    const { panel } = renderContent({ value: "a" }, { hiddenUntilFound: true });

    flush();

    expect(panel()).toHaveAttribute("hidden", "until-found");
  });

  it("hiddenUntilFound 命中 beforematch 时走正常展开流程并同步状态", () => {
    const onValueChange = vi.fn();
    const view = render(() => (
      <Accordion hiddenUntilFound onValueChange={onValueChange}>
        <AccordionItem value="a">
          <AccordionTrigger>标题</AccordionTrigger>
          <AccordionContent>正文</AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const panel = view.container.querySelector<HTMLElement>(
      '[data-slot="accordion-content"]',
    )!;

    flush();
    const event = new Event("beforematch", { bubbles: true, cancelable: true });
    panel.dispatchEvent(event);
    flush();

    expect(event.defaultPrevented).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(["a"]);
    expect(panel.getAttribute("data-open")).toBe("true");
    expect(panel).not.toHaveAttribute("hidden");
    expect(
      view.container
        .querySelector("[data-accordion-trigger]")
        ?.getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("hiddenUntilFound 的禁用项不会因 beforematch 展开", () => {
    const onValueChange = vi.fn();
    const view = render(() => (
      <Accordion hiddenUntilFound onValueChange={onValueChange}>
        <AccordionItem value="a" disabled>
          <AccordionTrigger>标题</AccordionTrigger>
          <AccordionContent>正文</AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const panel = view.container.querySelector<HTMLElement>(
      '[data-slot="accordion-content"]',
    )!;

    flush();
    const event = new Event("beforematch", { bubbles: true, cancelable: true });
    panel.dispatchEvent(event);
    flush();

    expect(event.defaultPrevented).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(panel).toHaveAttribute("hidden", "until-found");
  });

  it("用户 onBeforeMatch preventDefault 时不再执行内部展开", () => {
    const onValueChange = vi.fn();
    const onBeforeMatch = vi.fn((event: Event) => event.preventDefault());
    const view = render(() => (
      <Accordion hiddenUntilFound onValueChange={onValueChange}>
        <AccordionItem value="a">
          <AccordionTrigger>标题</AccordionTrigger>
          <AccordionContent onBeforeMatch={onBeforeMatch}>
            正文
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const panel = view.container.querySelector<HTMLElement>(
      '[data-slot="accordion-content"]',
    )!;

    flush();
    const event = new Event("beforematch", { bubbles: true, cancelable: true });
    panel.dispatchEvent(event);
    flush();

    expect(onBeforeMatch).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(panel).toHaveAttribute("hidden", "until-found");
  });

  it("keepMounted 时收起动画结束也不卸载", () => {
    const { panel, container } = renderContent(
      { value: "a" },
      { defaultValue: ["a"], keepMounted: true },
    );
    const trigger = container.querySelector<HTMLButtonElement>(
      "[data-accordion-trigger]",
    )!;

    fireEvent.click(trigger);

    flush();
    flush();
    expect(panel()).toHaveAttribute("data-open", "false");

    endCollapseAnimation(panel()!);
    flush();
    expect(panel()).not.toBeNull();
  });

  it("展开后渲染内容，收起动画结束后再卸载", () => {
    const { panel, container } = renderContent();
    const trigger = container.querySelector<HTMLButtonElement>(
      "[data-accordion-trigger]",
    )!;

    fireEvent.click(trigger);

    flush();
    flush();
    expect(panel()).not.toBeNull();
    flush();
    expect(panel()?.getAttribute("data-open")).toBe("true");

    fireEvent.click(trigger);

    flush();
    // 收起时 data-open 已是 false，但仍挂在 DOM 上等待动画
    flush();
    expect(panel()?.getAttribute("data-open")).toBe("false");
    // 退场动画播放期间不能加 hidden，否则浏览器里 animationend 永远不会触发
    expect(panel()).not.toHaveAttribute("hidden");

    endCollapseAnimation(panel()!);
    flush();
    expect(panel()).toBeNull();
  });

  it("退场没有收到 animationend 时由兜底定时器卸载", () => {
    vi.useFakeTimers();
    try {
      const { panel, container } = renderContent();
      const trigger = container.querySelector<HTMLButtonElement>(
        "[data-accordion-trigger]",
      )!;

      fireEvent.click(trigger);
      flush();
      fireEvent.click(trigger);
      flush();
      expect(panel()).not.toBeNull();
      expect(panel()).not.toHaveAttribute("hidden");

      vi.advanceTimersByTime(350);
      flush();
      expect(panel()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("动画名不匹配时保持挂载（只认 accordion-up）", () => {
    const { panel, container } = renderContent();
    const trigger = container.querySelector<HTMLButtonElement>(
      "[data-accordion-trigger]",
    )!;
    fireEvent.click(trigger);
    flush();
    fireEvent.click(trigger);
    flush();

    const event = new Event("animationend", { bubbles: true });
    Object.defineProperty(event, "animationName", { value: "fade-out" });
    fireEvent(panel()!, event);

    flush();

    expect(panel()).not.toBeNull();
  });

  it("重新打开时不重新测量高度（沿用已测量值）", () => {
    const { panel, container } = renderContent();
    const trigger = container.querySelector<HTMLButtonElement>(
      "[data-accordion-trigger]",
    )!;

    fireEvent.click(trigger);

    flush();
    const first = panel()!.style.getPropertyValue("--accordion-panel-height");
    fireEvent.click(trigger);
    flush();
    endCollapseAnimation(panel()!);
    fireEvent.click(trigger);
    flush();

    flush();

    expect(
      panel()!.style.getPropertyValue("--accordion-panel-height"),
    ).not.toBe("");
    flush();
    expect(first).toBe(
      panel()!.style.getPropertyValue("--accordion-panel-height"),
    );
  });
});

describe("AccordionContent - 高度与样式", () => {
  it("挂载后写入测量到的高度变量（jsdom 为 0px）", () => {
    const { panel } = renderContent({ value: "a" }, { defaultValue: ["a"] });

    flush();

    expect(panel()!.style.getPropertyValue("--accordion-panel-height")).toBe(
      "0px",
    );
  });

  it("内容包装层承载 class 与 classList，面板本身用固定样式", () => {
    const { panel } = renderContent({ value: "a" }, { defaultValue: ["a"] });
    const wrapper = panel()!.firstElementChild as HTMLElement;

    flush();

    expect(wrapper.className).toContain("my-content");
    flush();
    expect(wrapper.className).toContain("is-open");
    flush();
    expect(panel()!.className).not.toContain("my-content");
  });

  it("内部 id 用于 aria-controls，data-* 仍透传并渲染 children", () => {
    const view = render(() => (
      <Accordion defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>标题</AccordionTrigger>
          <AccordionContent id="panel-a" data-custom="yes">
            <span data-testid="inner">正文</span>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const panel = view.container.querySelector<HTMLElement>(
      '[data-slot="accordion-content"]',
    )!;

    flush();

    const trigger = view.container.querySelector<HTMLElement>(
      "[data-accordion-trigger]",
    )!;
    expect(panel.id).toMatch(/^accordion-content-/);
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.id).not.toBe("panel-a");
    flush();
    expect(panel.getAttribute("data-custom")).toBe("yes");
    flush();
    expect(view.getByTestId("inner")).toBeInTheDocument();
  });

  it("受控模式：外部把值清空后收起，动画结束后卸载", () => {
    const [value, setValue] = createSignal<string[]>(["a"]);
    const view = render(() => (
      <Accordion value={value()}>
        <AccordionItem value="a">
          <AccordionTrigger>标题</AccordionTrigger>
          <AccordionContent>
            <span data-testid="inner">正文</span>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const panel = () =>
      view.container.querySelector<HTMLElement>(
        '[data-slot="accordion-content"]',
      );

    flush();

    expect(panel()).not.toBeNull();

    setValue([]);
    flush();
    expect(panel()?.getAttribute("data-open")).toBe("false");

    endCollapseAnimation(panel()!);
    flush();
    expect(panel()).toBeNull();
  });
});

describe("AccordionContent - 用户回调与 style", () => {
  it("style 与内部高度变量合并，onAnimationEnd 可 preventDefault 接管退场", () => {
    const onAnimationEnd = vi.fn((event: Event) => event.preventDefault());
    const view = render(() => (
      <Accordion defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>标题</AccordionTrigger>
          <AccordionContent
            style={{ "background-color": "red" }}
            onAnimationEnd={onAnimationEnd}
          >
            <span>正文</span>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const panel = () =>
      view.container.querySelector<HTMLElement>(
        '[data-slot="accordion-content"]',
      );

    flush();

    expect(panel()!.style.backgroundColor).toBe("red");
    expect(
      panel()!.style.getPropertyValue("--accordion-panel-height"),
    ).not.toBe("");

    fireEvent.click(view.container.querySelector("button")!);
    flush();
    expect(panel()!.getAttribute("data-open")).toBe("false");

    endCollapseAnimation(panel()!);
    flush();

    expect(onAnimationEnd).toHaveBeenCalledTimes(1);
    expect(onAnimationEnd.mock.calls[0]?.[0]?.defaultPrevented).toBe(true);
    // 用户 preventDefault 后内部不再把 mounted 标记为结束，内容保留。
    expect(panel()).not.toBeNull();
  });

  it("用户 preventDefault 接管退场后，兜底定时器也不会卸载内容", () => {
    vi.useFakeTimers();
    try {
      const view = render(() => (
        <Accordion defaultValue={["a"]}>
          <AccordionItem value="a">
            <AccordionTrigger>标题</AccordionTrigger>
            <AccordionContent
              onAnimationEnd={(event) => event.preventDefault()}
            >
              正文
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      ));
      const panel = () =>
        view.container.querySelector<HTMLElement>(
          '[data-slot="accordion-content"]',
        );

      flush();
      fireEvent.click(view.container.querySelector("button")!);
      flush();
      endCollapseAnimation(panel()!);
      flush();

      vi.advanceTimersByTime(1000);
      flush();
      expect(panel()).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("展开动画结束时用户 preventDefault 不影响内容的正常展开态", () => {
    const onAnimationEnd = vi.fn((event: Event) => event.preventDefault());
    const view = render(() => (
      <Accordion defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>标题</AccordionTrigger>
          <AccordionContent onAnimationEnd={onAnimationEnd}>
            正文
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const panel = view.container.querySelector<HTMLElement>(
      '[data-slot="accordion-content"]',
    )!;

    flush();
    const event = new Event("animationend", {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, "animationName", { value: "accordion-down" });
    panel.dispatchEvent(event);
    flush();

    expect(onAnimationEnd).toHaveBeenCalledTimes(1);
    expect(panel.getAttribute("data-open")).toBe("true");
    expect(panel).not.toHaveAttribute("hidden");
  });
});
