import { fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "~/components/dialog/Dialog/Dialog";
import { DialogContent } from "~/components/dialog/DialogContent/DialogContent";
import { DialogTitle } from "~/components/dialog/DialogTitle/DialogTitle";
import { DialogTrigger } from "~/components/dialog/DialogTrigger/DialogTrigger";
import { Select } from "~/components/select/Select/Select";
import { SelectContent } from "~/components/select/SelectContent/SelectContent";
import { SelectItem } from "~/components/select/SelectItem/SelectItem";
import { SelectTrigger } from "~/components/select/SelectTrigger/SelectTrigger";
import { SelectValue } from "~/components/select/SelectValue/SelectValue";

/**
 * 嵌套浮层栈集成：Dialog 里再开 Select。
 *
 * 两个组件都通过 useEscapeLayer 注册层，Escape 只应关闭栈顶（先 Select、
 * 再 Dialog）；不能用"各自监听 document"的老实现，否则一次 Escape 会把整叠
 * 浮层一起关掉。滚动锁同理按引用计数释放。
 */

function dialogSurface(): HTMLElement | null {
  return document.querySelector('[data-slot="dialog-content"]');
}

function selectListbox(): HTMLElement | null {
  return document.querySelector('[role="listbox"]');
}

/** SelectContent 关闭时保留挂载（保住选项注册表），用 data-state 判断开合 */
function selectContentOpen(): boolean {
  const listbox = selectListbox();
  return listbox?.getAttribute("data-state") === "open";
}

function renderDialogWithSelect() {
  return render(() => (
    <Dialog defaultOpen>
      <DialogTrigger>打开</DialogTrigger>
      <DialogContent>
        <DialogTitle>标题</DialogTitle>
        <Select defaultValue="apple">
          <SelectTrigger>
            <SelectValue placeholder="选择" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">苹果</SelectItem>
            <SelectItem value="banana">香蕉</SelectItem>
          </SelectContent>
        </Select>
      </DialogContent>
    </Dialog>
  ));
}

describe("嵌套浮层栈 - Dialog + Select", () => {
  it("Escape 先关 Select，再关 Dialog", () => {
    const onSelectOpenChange = vi.fn();
    const onDialogOpenChange = vi.fn();

    render(() => (
      <Dialog defaultOpen onOpenChange={onDialogOpenChange}>
        <DialogContent>
          <DialogTitle>标题</DialogTitle>
          <Select defaultValue="apple" onOpenChange={onSelectOpenChange}>
            <SelectTrigger>
              <SelectValue placeholder="选择" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="apple">苹果</SelectItem>
            </SelectContent>
          </Select>
        </DialogContent>
      </Dialog>
    ));

    flush();
    expect(dialogSurface()).not.toBeNull();

    // 打开 Select：它是后入栈的层。
    const trigger = document.querySelector<HTMLElement>('[role="combobox"]')!;
    fireEvent.click(trigger);
    flush();
    expect(selectListbox()).not.toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    expect(onSelectOpenChange).toHaveBeenCalled();
    // 第一次是打开（true），Escape 后最后一次应为关闭（false）
    expect(onSelectOpenChange.mock.calls.at(-1)?.[0]).toBe(false);
    expect(onDialogOpenChange).not.toHaveBeenCalled();
    expect(selectContentOpen()).toBe(false);
    expect(dialogSurface()).not.toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    expect(onDialogOpenChange).toHaveBeenCalled();
    expect(onDialogOpenChange.mock.calls.at(-1)?.[0]).toBe(false);
  });

  it("Select 关闭后滚动锁引用计数归零，Dialog 仍能正常关闭", async () => {
    renderDialogWithSelect();

    flush();

    const trigger = document.querySelector<HTMLElement>('[role="combobox"]')!;
    fireEvent.click(trigger);
    flush();
    fireEvent.keyDown(document, { key: "Escape" });
    flush();

    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    // Dialog 的关闭/卸载由动画结束驱动；这里只断言滚动锁没有卡在"锁住"状态。
    await vi.waitFor(
      () => expect(document.body.style.overflow).not.toBe("hidden"),
      { timeout: 1000 },
    );
  });
});
