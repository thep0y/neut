import { fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Select } from "~/components/select/Select/Select";
import { SelectContent } from "~/components/select/SelectContent/SelectContent";
import { SelectItem } from "~/components/select/SelectItem/SelectItem";
import { SelectTrigger } from "~/components/select/SelectTrigger/SelectTrigger";
import { flush } from "solid-js";

/**
 * `SelectContent deferItems`：选项首次打开前不挂载，下一个任务里预热；
 * 预热后保持挂载，开合不再重建。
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
  it("关闭时不挂载选项，预热任务执行后才挂载并保持", async () => {
    vi.useFakeTimers();
    const view = renderDefer();

    flush();

    expect(options()).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(0);
    flush();

    expect(options()).toHaveLength(2);

    // 再次关闭/打开沿用同一批节点，不重复挂载
    const trigger = document.querySelector<HTMLElement>('[role="combobox"]')!;
    fireEvent.click(trigger);
    flush();
    expect(options()).toHaveLength(2);
    fireEvent.click(trigger);
    flush();
    expect(options()).toHaveLength(2);

    view.unmount();
  });

  it("预热前打开面板会立即挂载，并取消待执行的预热任务", async () => {
    vi.useFakeTimers();
    const view = renderDefer();

    flush();

    const trigger = document.querySelector<HTMLElement>('[role="combobox"]')!;
    fireEvent.click(trigger);
    flush();

    expect(options()).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);

    view.unmount();
  });

  it("open 时不触发预热任务（直接打开路径）", async () => {
    vi.useFakeTimers();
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
});
