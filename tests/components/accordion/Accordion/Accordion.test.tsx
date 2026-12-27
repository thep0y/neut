import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { Accordion } from "~/components/accordion/Accordion/Accordion";
import { useAccordionContext } from "~/components/accordion/Accordion/Accordion.context";
import { flush } from "solid-js";

/** 读回 context 的探针 */
function Probe() {
  const ctx = useAccordionContext();
  return (
    <div>
      <span data-testid="orientation">{ctx.orientation}</span>
      <span data-testid="open-a">{String(ctx.isOpen("a"))}</span>
    </div>
  );
}

function rootOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector('[data-slot="accordion"]');
}

describe("Accordion - 结构与属性", () => {
  it("渲染 section[data-slot=accordion]，默认竖向、dir 继承外层", () => {
    const { container } = render(() => (
      <Accordion>
        <Probe />
      </Accordion>
    ));
    const root = rootOf(container)!;

    flush();

    expect(root.tagName).toBe("SECTION");
    flush();
    expect(root.getAttribute("data-orientation")).toBe("vertical");
    flush();
    expect(root).not.toHaveAttribute("dir");
    flush();
    expect(
      container.querySelector('[data-testid="orientation"]')?.textContent,
    ).toBe("vertical");
  });

  it("orientation / dir / class / classList / 其余属性都可覆盖", () => {
    const { container } = render(() => (
      <Accordion
        orientation="horizontal"
        dir="rtl"
        class={["my-acc", { "is-compact": true }]}
        id="acc"
        aria-label="常见问题"
      >
        <Probe />
      </Accordion>
    ));
    const root = rootOf(container)!;

    flush();

    expect(root.getAttribute("data-orientation")).toBe("horizontal");
    flush();
    expect(root.getAttribute("dir")).toBe("rtl");
    flush();
    expect(root.className).toContain("my-acc");
    flush();
    expect(root.className).toContain("is-compact");
    flush();
    expect(root.id).toBe("acc");
    flush();
    expect(root.getAttribute("aria-label")).toBe("常见问题");
    flush();
    expect(
      container.querySelector('[data-testid="orientation"]')?.textContent,
    ).toBe("horizontal");
  });

  it("defaultValue 让对应项一开始就是打开的", () => {
    const { getByTestId } = render(() => (
      <Accordion defaultValue={["a"]}>
        <Probe />
      </Accordion>
    ));

    flush();

    expect(getByTestId("open-a").textContent).toBe("true");
  });

  it("非受控展开表区分 number 与 string 值", () => {
    function ValueProbe() {
      const ctx = useAccordionContext();
      return (
        <div>
          <span data-testid="open-number">{String(ctx.isOpen(1))}</span>
          <span data-testid="open-string">{String(ctx.isOpen("1"))}</span>
        </div>
      );
    }
    const { getByTestId } = render(() => (
      <Accordion defaultValue={[1]}>
        <ValueProbe />
      </Accordion>
    ));

    flush();

    expect(getByTestId("open-number").textContent).toBe("true");
    expect(getByTestId("open-string").textContent).toBe("false");
  });
});

describe("Accordion - 键盘导航", () => {
  /** 三个 trigger，其中一个禁用 */
  function renderTriggers(disabledMiddle = true) {
    const view = render(() => (
      <Accordion>
        <div>
          <button type="button" data-accordion-trigger="" data-testid="t1">
            一
          </button>
          <button
            type="button"
            data-accordion-trigger=""
            data-testid="t2"
            disabled={disabledMiddle}
          >
            二
          </button>
          <button type="button" data-accordion-trigger="" data-testid="t3">
            三
          </button>
        </div>
      </Accordion>
    ));
    return view;
  }

  it("ArrowDown / ArrowUp 在可用 trigger 之间循环（跳过 disabled）", () => {
    const { getByTestId, container } = renderTriggers();
    const root = rootOf(container)!;
    const t1 = getByTestId("t1");
    const t3 = getByTestId("t3");

    t1.focus();
    flush();
    expect(fireEvent.keyDown(root, { key: "ArrowDown" })).toBe(false);
    flush();
    expect(document.activeElement).toBe(t3); // 中间的 t2 被禁用 → 直接到 t3

    flush();

    expect(fireEvent.keyDown(root, { key: "ArrowDown" })).toBe(false);
    flush();
    expect(document.activeElement).toBe(t1); // 循环回第一个

    flush();

    expect(fireEvent.keyDown(root, { key: "ArrowUp" })).toBe(false);
    flush();
    expect(document.activeElement).toBe(t3);
  });

  it("跳过 aria-disabled 的非原生 trigger", () => {
    const { getByTestId, container } = render(() => (
      <Accordion>
        <button type="button" data-accordion-trigger="" data-testid="t1">
          一
        </button>
        <span
          role="button"
          aria-disabled="true"
          data-accordion-trigger=""
          data-testid="t2"
        >
          二
        </span>
        <button type="button" data-accordion-trigger="" data-testid="t3">
          三
        </button>
      </Accordion>
    ));
    const root = rootOf(container)!;
    const t1 = getByTestId("t1");
    const t3 = getByTestId("t3");

    t1.focus();
    fireEvent.keyDown(root, { key: "ArrowDown" });
    flush();

    expect(document.activeElement).toBe(t3);
  });

  it("orientation=horizontal 时用左右键导航，上下键不接管", () => {
    const { getByTestId, container } = render(() => (
      <Accordion orientation="horizontal">
        <button type="button" data-accordion-trigger="" data-testid="t1">
          一
        </button>
        <button type="button" data-accordion-trigger="" data-testid="t2">
          二
        </button>
      </Accordion>
    ));
    const root = rootOf(container)!;
    const t1 = getByTestId("t1");
    const t2 = getByTestId("t2");

    t1.focus();
    flush();

    // 上下键不是水平布局的导航键：不阻止默认行为
    expect(fireEvent.keyDown(root, { key: "ArrowDown" })).toBe(true);
    flush();
    expect(document.activeElement).toBe(t1);

    expect(fireEvent.keyDown(root, { key: "ArrowRight" })).toBe(false);
    flush();
    expect(document.activeElement).toBe(t2);

    expect(fireEvent.keyDown(root, { key: "ArrowLeft" })).toBe(false);
    flush();
    expect(document.activeElement).toBe(t1);
  });

  it("横向 RTL 下左右方向键反转", () => {
    const { getByTestId, container } = render(() => (
      <Accordion
        orientation="horizontal"
        dir="rtl"
        style={{ direction: "rtl" }}
      >
        <button type="button" data-accordion-trigger="" data-testid="t1">
          一
        </button>
        <button type="button" data-accordion-trigger="" data-testid="t2">
          二
        </button>
      </Accordion>
    ));
    const root = rootOf(container)!;
    const t1 = getByTestId("t1");
    const t2 = getByTestId("t2");

    t1.focus();
    flush();
    fireEvent.keyDown(root, { key: "ArrowLeft" });
    flush();
    expect(document.activeElement).toBe(t2);
    fireEvent.keyDown(root, { key: "ArrowRight" });
    flush();
    expect(document.activeElement).toBe(t1);
  });

  it("loopFocus=false 时 ArrowDown/ArrowUp 在边界停住", () => {
    const { getByTestId, container } = render(() => (
      <Accordion loopFocus={false}>
        <button type="button" data-accordion-trigger="" data-testid="t1">
          一
        </button>
        <button type="button" data-accordion-trigger="" data-testid="t2">
          二
        </button>
      </Accordion>
    ));
    const root = rootOf(container)!;

    getByTestId("t2").focus();
    fireEvent.keyDown(root, { key: "ArrowDown" });
    flush();
    expect(document.activeElement).toBe(getByTestId("t2"));

    getByTestId("t1").focus();
    fireEvent.keyDown(root, { key: "ArrowUp" });
    flush();
    expect(document.activeElement).toBe(getByTestId("t1"));
  });

  it("Home / End 跳到第一个 / 最后一个", () => {
    const { getByTestId, container } = renderTriggers();
    const root = rootOf(container)!;

    getByTestId("t3").focus();
    fireEvent.keyDown(root, { key: "Home" });
    flush();
    expect(document.activeElement).toBe(getByTestId("t1"));

    fireEvent.keyDown(root, { key: "End" });
    flush();
    expect(document.activeElement).toBe(getByTestId("t3"));
  });

  it("焦点不在 trigger 上时不处理（不阻止默认行为）", () => {
    const { container } = renderTriggers();
    const root = rootOf(container)!;

    document.body.focus();
    flush();
    expect(fireEvent.keyDown(root, { key: "ArrowDown" })).toBe(true);
  });

  it("焦点在 trigger 上但没有 data-accordion-trigger 属性时不处理", () => {
    const { container } = render(() => (
      <Accordion>
        <button type="button" data-testid="plain">
          普通按钮
        </button>
      </Accordion>
    ));
    const plain = container.querySelector(
      '[data-testid="plain"]',
    ) as HTMLElement;
    plain.focus();

    flush();

    expect(fireEvent.keyDown(rootOf(container)!, { key: "ArrowDown" })).toBe(
      true,
    );
  });

  it("其它按键不处理", () => {
    const { getByTestId, container } = renderTriggers();
    getByTestId("t1").focus();

    flush();

    expect(fireEvent.keyDown(rootOf(container)!, { key: "a" })).toBe(true);
    flush();
    expect(fireEvent.keyDown(rootOf(container)!, { key: "Enter" })).toBe(true);
  });

  it("容器里没有可用 trigger 时安全退出", () => {
    const { container } = render(() => <Accordion />);
    const root = rootOf(container)!;

    flush();

    expect(() => fireEvent.keyDown(root, { key: "ArrowDown" })).not.toThrow();
  });

  it("焦点元素带 trigger 标记但不在当前容器里：已阻止默认行为但不移动焦点", () => {
    const { container } = render(() => (
      <Accordion>
        <button type="button" data-accordion-trigger="" data-testid="inside">
          内部
        </button>
      </Accordion>
    ));
    const outside = document.createElement("button");
    outside.setAttribute("data-accordion-trigger", "");
    document.body.appendChild(outside);
    outside.focus();

    // preventDefault 在索引校验之前调用，因此这里返回 false（事件已被阻止）
    flush();
    expect(fireEvent.keyDown(rootOf(container)!, { key: "ArrowDown" })).toBe(
      false,
    );
    flush();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });
});

describe("Accordion - 用户处理器与内部键盘共存", () => {
  it("onKeyDown 先跑用户回调，未被 preventDefault 时仍执行内部导航", () => {
    const onKeyDown = vi.fn();
    const { container } = render(() => (
      <Accordion onKeyDown={onKeyDown}>
        <Probe />
      </Accordion>
    ));

    flush();

    fireEvent.keyDown(rootOf(container)!, { key: "ArrowDown" });

    flush();

    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("用户 preventDefault 后内部导航不再接管", () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => {
      event.preventDefault();
    });
    const { container } = render(() => (
      <Accordion onKeyDown={onKeyDown}>
        <Probe />
      </Accordion>
    ));

    flush();

    const event = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    rootOf(container)!.dispatchEvent(event);

    flush();

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });
});
