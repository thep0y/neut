import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Collapsible } from "~/components/collapsible/Collapsible/Collapsible";
import { CollapsibleContent } from "~/components/collapsible/CollapsibleContent/CollapsibleContent";
import { CollapsibleTrigger } from "~/components/collapsible/CollapsibleTrigger/CollapsibleTrigger";

/**
 * Collapsible 集成测试：Trigger 翻转根状态，Content 根据同一个状态挂载 / 卸载。
 * 单测分别覆盖了各部件；这里验证它们通过 context 协作的净效果。
 */
function renderCollapsible(rootProps: Record<string, unknown> = {}) {
  const view = render(() => (
    <Collapsible {...rootProps}>
      <CollapsibleTrigger>详情</CollapsibleTrigger>
      <CollapsibleContent>
        <p data-testid="body">折叠内容</p>
      </CollapsibleContent>
    </Collapsible>
  ));
  const trigger = () =>
    view.container.querySelector<HTMLButtonElement>(
      '[data-slot="collapsible-trigger"]',
    ) as HTMLButtonElement;
  const root = () =>
    view.container.querySelector<HTMLElement>(
      '[data-slot="collapsible"]',
    ) as HTMLElement;
  return { ...view, trigger, root };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Collapsible - 组合行为", () => {
  it("点击 trigger 展开内容，再点击收起", () => {
    const { trigger, root, queryByTestId } = renderCollapsible();

    flush();

    expect(queryByTestId("body")).toBeNull();
    flush();
    expect(root().getAttribute("data-open")).toBeNull();

    fireEvent.click(trigger());
    flush();
    expect(queryByTestId("body")).not.toBeNull();
    flush();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    flush();
    expect(root().getAttribute("data-open")).toBe("");

    fireEvent.click(trigger());
    flush();
    // 没有自定义 CSS 动画时关闭立即卸载。
    expect(queryByTestId("body")).toBeNull();
    flush();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    flush();
    expect(root().getAttribute("data-open")).toBeNull();
  });

  it("trigger 的 aria-controls 指向 content 的 id", () => {
    const { trigger } = renderCollapsible({ defaultOpen: true });

    flush();

    const content = document.querySelector<HTMLElement>(
      '[data-slot="collapsible-content"]',
    )!;
    expect(trigger()).toHaveAttribute("aria-controls", content.id);
    expect(content.id).toMatch(/^collapsible-content-/);
  });

  it("onOpenChange 与内容挂载同步，并在展开/收起两向都回调", () => {
    const onOpenChange = vi.fn();
    const { trigger, queryByTestId } = renderCollapsible({ onOpenChange });

    fireEvent.click(trigger());
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    flush();
    expect(queryByTestId("body")).not.toBeNull();

    fireEvent.click(trigger());
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    flush();
    expect(queryByTestId("body")).toBeNull();
  });

  it("快速连续开关不产生响应式诊断", () => {
    const [open, setOpen] = createSignal(false);
    const view = render(() => (
      <Collapsible open={open()}>
        <CollapsibleTrigger>详情</CollapsibleTrigger>
        <CollapsibleContent>
          <p data-testid="body">折叠内容</p>
        </CollapsibleContent>
      </Collapsible>
    ));

    setOpen(true);
    flush();
    setOpen(false);
    flush();
    setOpen(true);
    flush();
    expect(view.queryByTestId("body")).not.toBeNull();

    setOpen(false);
    flush();
    expect(view.queryByTestId("body")).toBeNull();
  });

  it("受控组合：内容跟随外部 open，而不是自身点击", () => {
    const [open, setOpen] = createSignal(false);
    const onOpenChange = vi.fn();
    const view = render(() => (
      <Collapsible open={open()} onOpenChange={onOpenChange}>
        <CollapsibleTrigger>详情</CollapsibleTrigger>
        <CollapsibleContent>
          <p data-testid="body">折叠内容</p>
        </CollapsibleContent>
      </Collapsible>
    ));
    const trigger = () =>
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="collapsible-trigger"]',
      ) as HTMLButtonElement;

    flush();

    expect(view.queryByTestId("body")).toBeNull();

    fireEvent.click(trigger());
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    flush();
    expect(view.queryByTestId("body")).toBeNull();

    setOpen(true);
    flush();
    expect(view.queryByTestId("body")).not.toBeNull();
    flush();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");

    setOpen(false);
    flush();
    expect(view.queryByTestId("body")).toBeNull();
  });
});

describe("Collapsible - 上下文约束", () => {
  it("CollapsibleTrigger 脱离 Collapsible 抛中文错误", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() =>
      render(() => <CollapsibleTrigger>孤立</CollapsibleTrigger>),
    ).toThrow(/<Collapsible> 必须渲染在 <Collapsible> 内部/);

    error.mockRestore();
  });

  it("CollapsibleContent 脱离 Collapsible 抛中文错误", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() =>
      render(() => <CollapsibleContent>孤立</CollapsibleContent>),
    ).toThrow(/<Collapsible> 必须渲染在 <Collapsible> 内部/);

    error.mockRestore();
  });
});
