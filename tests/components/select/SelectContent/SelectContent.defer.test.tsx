import { fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Select } from "~/components/select/Select/Select";
import { SelectContent } from "~/components/select/SelectContent/SelectContent";
import { SelectItem } from "~/components/select/SelectItem/SelectItem";
import { SelectTrigger } from "~/components/select/SelectTrigger/SelectTrigger";
import { createSignal, flush } from "solid-js";

/**
 * `SelectContent deferItems`：选项首次打开前不挂载，打开时才挂载，
 * 之后保持挂载，开合不再重建。关闭态不调度任何预热任务。
 */
function renderDefer() {
  return render(() => (
    <Select defaultValue="apple" items={[{ value: "apple", label: "苹果" }]}>
      <SelectTrigger>
        <span data-slot="trigger-label">苹果</span>
      </SelectTrigger>
      <SelectContent deferItems>
        <SelectItem value="apple">苹果</SelectItem>
        <SelectItem value="banana">香蕉</SelectItem>
      </SelectContent>
    </Select>
  ));
}

const options = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("SelectContent - deferItems", () => {
  it("关闭时不挂载选项，打开后才挂载并保持", () => {
    const view = renderDefer();
    flush();

    expect(options()).toHaveLength(0);

    const trigger = document.querySelector<HTMLElement>('[role="combobox"]')!;
    fireEvent.click(trigger);
    flush();
    expect(options()).toHaveLength(2);

    // 再次关闭/打开沿用同一批节点，不重复挂载
    fireEvent.click(trigger);
    flush();
    fireEvent.click(trigger);
    flush();
    expect(options()).toHaveLength(2);

    view.unmount();
  });

  it("关闭态不调度预热任务，也不在下一个任务里挂载选项", async () => {
    vi.useFakeTimers();
    const view = renderDefer();
    flush();

    expect(vi.getTimerCount()).toBe(0);

    await vi.advanceTimersByTimeAsync(0);
    flush();
    expect(options()).toHaveLength(0);

    view.unmount();
  });

  it("open 时不触发预热任务（直接打开路径）", () => {
    vi.useFakeTimers();
    // 打开态正常会排一帧 rAF 做进场动画；这里把它与预热定时器分开统计，
    // 只断言没有额外的 setTimeout 预热任务。
    vi.spyOn(globalThis, "requestAnimationFrame").mockReturnValue(0);
    const view = render(() => (
      <Select defaultOpen>
        <SelectTrigger>
          <span data-slot="trigger-label">苹果</span>
        </SelectTrigger>
        <SelectContent deferItems>
          <SelectItem value="apple">苹果</SelectItem>
        </SelectContent>
      </Select>
    ));

    flush();

    expect(options()).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);

    view.unmount();
  });

  it("父级用 signal 传 deferItems：初始快照生效，后续改 default 不覆盖已挂载选项", () => {
    const [deferItems, setDeferItems] = createSignal(false);
    const view = render(() => (
      <Select
        defaultOpen
        defaultValue="apple"
        items={[{ value: "apple", label: "苹果" }]}
      >
        <SelectTrigger>
          <span data-slot="trigger-label">苹果</span>
        </SelectTrigger>
        <SelectContent deferItems={deferItems()}>
          <SelectItem value="apple">苹果</SelectItem>
          <SelectItem value="banana">香蕉</SelectItem>
        </SelectContent>
      </Select>
    ));
    flush();
    expect(options()).toHaveLength(2);

    setDeferItems(true);
    flush();
    expect(options()).toHaveLength(2);

    view.unmount();
  });
});
