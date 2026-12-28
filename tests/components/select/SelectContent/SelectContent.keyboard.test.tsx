import { fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Select } from "~/components/select/Select/Select";
import { SelectContent } from "~/components/select/SelectContent/SelectContent";
import { SelectItem } from "~/components/select/SelectItem/SelectItem";
import { flush } from "solid-js";

/**
 * `SelectContent` 在打开期间把 keydown / pointerdown 绑到 document
 * （这样不抢焦点也能用方向键），关闭时解绑。这里覆盖这套文档级监听：
 * Enter / Space 选中、Escape 关闭、Tab 关闭、以及点击外部关闭。
 */
async function renderOpen(
  props: {
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    onOpenChange?: (open: boolean) => void;
  } = {},
) {
  const view = render(() => (
    <Select
      defaultOpen
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      onOpenChange={props.onOpenChange}
    >
      <SelectContent>
        <SelectItem value="apple">苹果</SelectItem>
        <SelectItem value="banana">香蕉</SelectItem>
        <SelectItem value="cherry" disabled>
          樱桃
        </SelectItem>
      </SelectContent>
    </Select>
  ));
  // 文档级监听在 effect 里绑定，等微任务落地后再派发
  await Promise.resolve();
  await Promise.resolve();
  return view;
}

const items = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

/** 高亮以 presence 形式输出 data-highlighted（与 select.integration.test.tsx 的判定一致） */
const highlighted = () =>
  items().find((el) => el.hasAttribute("data-highlighted")) ?? null;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SelectContent - 文档级键盘", () => {
  it("ArrowDown / ArrowUp 在可用项之间移动高亮", async () => {
    await renderOpen();

    fireEvent.keyDown(document, { key: "ArrowDown" });

    flush();
    flush();
    expect(highlighted()).toBe(items()[0]);

    fireEvent.keyDown(document, { key: "ArrowDown" });

    flush();
    flush();
    expect(highlighted()).toBe(items()[1]);

    fireEvent.keyDown(document, { key: "ArrowUp" });

    flush();
    flush();
    expect(highlighted()).toBe(items()[0]);
  });

  it("没有高亮时 ArrowUp 从最后一个可用项开始", async () => {
    await renderOpen();

    fireEvent.keyDown(document, { key: "ArrowUp" });

    flush();

    // cherry 是 disabled，最后一个可用项是 banana
    flush();
    expect(highlighted()).toBe(items()[1]);
  });

  it("高亮会跳过 disabled 项", async () => {
    await renderOpen();

    fireEvent.keyDown(document, { key: "ArrowDown" });

    flush();
    fireEvent.keyDown(document, { key: "ArrowDown" });
    flush();
    fireEvent.keyDown(document, { key: "ArrowDown" });
    flush();

    // 第三项 disabled，应环绕回第一项
    flush();
    expect(highlighted()).toBe(items()[0]);
  });

  it("Enter 选中当前高亮项", async () => {
    const onValueChange = vi.fn();
    await renderOpen({ onValueChange });

    fireEvent.keyDown(document, { key: "ArrowDown" });

    flush();
    fireEvent.keyDown(document, { key: "Enter" });
    flush();

    flush();

    expect(onValueChange).toHaveBeenCalledWith("apple", expect.anything());
  });

  it("空格同样选中当前高亮项", async () => {
    const onValueChange = vi.fn();
    await renderOpen({ onValueChange });

    fireEvent.keyDown(document, { key: "ArrowDown" });

    flush();
    fireEvent.keyDown(document, { key: " " });
    flush();

    flush();

    expect(onValueChange).toHaveBeenCalledWith("apple", expect.anything());
  });

  it("没有高亮时 Enter 不选中任何项", async () => {
    const onValueChange = vi.fn();
    await renderOpen({ onValueChange });

    fireEvent.keyDown(document, { key: "Enter" });

    flush();

    flush();

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("Escape 关闭面板", async () => {
    const onOpenChange = vi.fn();
    await renderOpen({ onOpenChange });

    fireEvent.keyDown(document, { key: "Escape" });

    flush();

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("Tab 关闭面板但不阻止默认行为", async () => {
    const onOpenChange = vi.fn();
    await renderOpen({ onOpenChange });

    const notCanceled = fireEvent.keyDown(document, { key: "Tab" });

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    flush();
    expect(notCanceled).toBe(true);
  });

  it("无关按键不改变任何状态", async () => {
    const onOpenChange = vi.fn();
    await renderOpen({ onOpenChange });

    fireEvent.keyDown(document, { key: "a" });

    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("关闭后解绑文档级监听", async () => {
    const onOpenChange = vi.fn();
    await renderOpen({ onOpenChange });
    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    onOpenChange.mockClear();

    fireEvent.keyDown(document, { key: "ArrowDown" });

    flush();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("SelectContent - 点击外部", () => {
  it("pointerdown 落在面板之外时关闭且不阻断传播", async () => {
    const onOpenChange = vi.fn();
    await renderOpen({ onOpenChange });
    const outside = document.createElement("div");
    let reachedTarget = false;
    outside.addEventListener("pointerdown", () => {
      reachedTarget = true;
    });
    document.body.appendChild(outside);

    const event = new Event("pointerdown", { bubbles: true, cancelable: true });
    outside.dispatchEvent(event);

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    expect(reachedTarget).toBe(true);
  });

  it("pointerdown 落在面板之内时不关闭", async () => {
    const onOpenChange = vi.fn();
    await renderOpen({ onOpenChange });

    fireEvent.pointerDown(items()[0]!);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("SelectContent - 打开时的动画状态", () => {
  it("data-state 比可见性晚一帧变 open（给选中项对齐留时间）", async () => {
    // animationState 走 requestAnimationFrame：打开瞬间仍是 closed，
    // 下一帧才变 open，避免"动画播到一半才跳到正确位置"
    vi.useFakeTimers();
    try {
      render(() => (
        <Select defaultOpen>
          <SelectContent data-testid="animated">
            <SelectItem value="apple">苹果</SelectItem>
          </SelectContent>
        </Select>
      ));
      await vi.advanceTimersByTimeAsync(0);
      const content = () => document.querySelector('[data-testid="animated"]');
      flush();
      expect(content()?.getAttribute("data-state")).toBe("closed");

      await vi.advanceTimersByTimeAsync(16);
      flush();
      expect(content()?.getAttribute("data-state")).toBe("open");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("SelectContent - Home/End/Page 与 typeahead", () => {
  it("Home / End 跳到首尾可用项", async () => {
    await renderOpen();

    fireEvent.keyDown(document, { key: "End" });
    flush();
    expect(highlighted()).toBe(items()[1]);

    fireEvent.keyDown(document, { key: "Home" });
    flush();
    expect(highlighted()).toBe(items()[0]);
  });

  it("PageDown / PageUp 按 10 项步进并夹在合法范围", async () => {
    await renderOpen();

    fireEvent.keyDown(document, { key: "ArrowDown" });
    flush();
    fireEvent.keyDown(document, { key: "PageDown" });
    flush();
    expect(highlighted()).toBe(items()[1]);

    fireEvent.keyDown(document, { key: "PageUp" });
    flush();
    expect(highlighted()).toBe(items()[0]);
  });

  it("可打印字符按前缀跳转（typeahead），并跳过 disabled", async () => {
    await renderOpen();

    // 标签是中文，用首字做前缀匹配。
    fireEvent.keyDown(document, { key: "香" });
    flush();
    expect(highlighted()).toBe(items()[1]);

    // 樱桃是 disabled，没有可匹配的可用项。
    fireEvent.keyDown(document, { key: "樱" });
    flush();
    expect(highlighted()).toBe(items()[1]);
  });

  it("带修饰键的字符不触发 typeahead", async () => {
    await renderOpen();

    fireEvent.keyDown(document, { key: "香", ctrlKey: true });
    flush();

    expect(highlighted()).toBeNull();
  });
});

describe("SelectContent - 空列表键盘", () => {
  it("没有可用项时 Home/End/Page 不抛错也不产生高亮", async () => {
    render(() => (
      <Select defaultOpen>
        <SelectContent>
          <SelectItem value="apple" disabled>
            苹果
          </SelectItem>
        </SelectContent>
      </Select>
    ));
    await Promise.resolve();
    await Promise.resolve();

    fireEvent.keyDown(document, { key: "Home" });
    fireEvent.keyDown(document, { key: "End" });
    fireEvent.keyDown(document, { key: "PageDown" });
    fireEvent.keyDown(document, { key: "香" });
    flush();

    expect(highlighted()).toBeNull();
  });
});

describe("SelectContent - 高亮项滚动", () => {
  it("只调整列表 scrollTop，不调用 scrollIntoView", async () => {
    await renderOpen({ defaultValue: "apple" });
    const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
    const option = list.querySelector<HTMLElement>('[data-value="banana"]')!;

    Object.defineProperty(option, "offsetTop", {
      configurable: true,
      value: 150,
    });
    Object.defineProperty(option, "offsetHeight", {
      configurable: true,
      value: 20,
    });
    Object.defineProperty(list, "clientHeight", {
      configurable: true,
      value: 100,
    });
    list.scrollTop = 0;

    fireEvent.keyDown(document, { key: "ArrowDown" });
    flush();
    flush();
    fireEvent.keyDown(document, { key: "ArrowDown" });
    flush();
    flush();

    expect(list.scrollTop).toBe(70);
  });

  it("高亮项在视口上方时滚到该项顶部", async () => {
    await renderOpen({ defaultValue: "apple" });
    const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
    const option = list.querySelector<HTMLElement>('[data-value="apple"]')!;

    Object.defineProperty(option, "offsetTop", {
      configurable: true,
      value: 10,
    });
    Object.defineProperty(option, "offsetHeight", {
      configurable: true,
      value: 20,
    });
    Object.defineProperty(list, "clientHeight", {
      configurable: true,
      value: 100,
    });
    list.scrollTop = 40;

    fireEvent.keyDown(document, { key: "ArrowDown" });
    flush();
    flush();

    expect(list.scrollTop).toBe(10);
  });
});
