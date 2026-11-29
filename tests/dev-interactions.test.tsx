import { fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { collectSections, devSectionModules } from "~tests/utils/dev-sections";

/**
 * dev 示例的交互冒烟。
 *
 * 静态渲染冒烟只能发现"挂载时就报警"的问题；这一轮修过的告警绝大多数发生在
 * 交互里（展开手风琴、翻月、关闭 Combobox、切换受控题目、滚动消息列表）。
 * 因此这里对每个 Section 做一轮通用交互：点击触发器/打开下拉/按月翻页/
 * 勾选选项/滚动消息容器，然后断言没有任何 Solid dev 诊断。
 *
 * jsdom 没有布局，所以这里不验证效果本身，只验证"交互过程不产生诊断与异常"。
 */

function collectDiagnosticMessages(messages: string[]): string[] {
  return messages.filter((message) => /^\[[A-Z][A-Z0-9_]*\]/m.test(message));
}

const TRIGGER_SELECTOR = [
  '[data-slot$="-trigger"]',
  '[data-slot="accordion-trigger"]',
  '[role="combobox"]',
].join(", ");

const ITEM_SELECTOR = [
  '[role="option"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
].join(", ");

/** 点击一个元素；jsdom 缺少的浏览器 API 可能抛错，冒烟不因此失败 */
function safeClick(element: Element | null | undefined) {
  if (!element) return;
  try {
    fireEvent.click(element);
    flush();
  } catch {
    // 交互本身不是断言对象：诊断与挂载异常才是
  }
}

function closeTransientLayers(container: HTMLElement) {
  try {
    fireEvent.keyDown(document.body, { key: "Escape" });
    flush();
  } catch {
    // 忽略
  }
  // 指针移开，关闭 hover 触发的浮层
  safeClick(container);
}

function driveInteractions(container: HTMLElement) {
  const triggers = Array.from(
    container.querySelectorAll<HTMLElement>(TRIGGER_SELECTOR),
  ).slice(0, 6);

  for (const trigger of triggers) {
    safeClick(trigger);

    // 展开后如果有选项/菜单项，点第一个把"选择/关闭"路径也走一遍
    const item = document.querySelector<HTMLElement>(ITEM_SELECTOR);
    safeClick(item);

    closeTransientLayers(container);
  }

  // 日历：翻到下个月（会触发月份列重建与下拉选项更新）
  safeClick(container.querySelector('[aria-label="Next month"]'));
  safeClick(container.querySelector('[aria-label="Previous month"]'));

  // 选项类组件：勾选第一个可用项
  safeClick(
    container.querySelector<HTMLInputElement>(
      'input[type="radio"]:not([disabled]), input[type="checkbox"]:not([disabled])',
    ),
  );

  // 消息列表：滚动一次，驱动 start/end 状态
  const scroller = container.querySelector('[data-slot="message-scroller"]');
  if (scroller) {
    try {
      fireEvent.scroll(scroller);
      flush();
    } catch {
      // 忽略
    }
  }
}

describe("dev playground 交互冒烟", () => {
  it("全部示例交互后不产生任何 Solid 诊断", async () => {
    const messages: string[] = [];
    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation((...args: unknown[]) => {
        messages.push(args.map(String).join(" "));
      });
    const warnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation((...args: unknown[]) => {
        messages.push(args.map(String).join(" "));
      });

    const failures: string[] = [];
    let rendered = 0;
    try {
      for (const [path, mod] of Object.entries(devSectionModules)) {
        for (const section of collectSections(mod)) {
          try {
            const view = render(() => <section.component />);
            flush();
            await Promise.resolve();
            flush();

            driveInteractions(view.container);
            flush();

            view.unmount();
            rendered++;
          } catch (error) {
            failures.push(
              path +
                " :: " +
                (error instanceof Error ? error.message : String(error)),
            );
          }
          flush();
        }
      }
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }

    const diagnostics = collectDiagnosticMessages(messages);

    expect(failures).toEqual([]);
    expect(rendered).toBeGreaterThan(0);
    expect(diagnostics).toEqual([]);
  }, 600000);
});
