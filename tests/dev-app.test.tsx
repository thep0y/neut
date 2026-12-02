import { describe, expect, it, vi } from "vitest";
import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";

/**
 * dev playground 路由反馈测试。
 *
 * 路由页面由 `lazy()` 加载：模块下载/编译期间子树是 pending 的，若没有
 * `<Loading>` 边界，渲染会 hold 且屏幕上没有任何反馈（Solid 2 dev 报
 * SILENT_HOLD）。这里把 questionnaire 页面模块人为延迟 300ms，断言：
 * - 等待期间显示骨架（page-fallback）；
 * - 加载完成后换成真实页面；
 * - 全程没有 Solid 诊断。
 */
vi.mock("../dev/pages/questionnaire-page", async () => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return { default: () => <div data-testid="loaded-page">loaded</div> };
});

describe("dev playground 路由加载反馈", () => {
  it("lazy 页面加载期间显示骨架且不产生诊断", async () => {
    const messages: string[] = [];
    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation((...args: unknown[]) => {
        messages.push(args.map(String).join(" "));
      });

    window.history.pushState({}, "", "/questionnaire");
    const { default: App } = await import("../dev/App");
    const view = render(() => <App />);

    flush();
    expect(
      view.container.querySelector('[data-slot="page-fallback"]'),
    ).not.toBeNull();

    await new Promise((resolve) => setTimeout(resolve, 400));
    flush();
    expect(
      view.container.querySelector('[data-testid="loaded-page"]'),
    ).not.toBeNull();
    expect(
      view.container.querySelector('[data-slot="page-fallback"]'),
    ).toBeNull();

    view.unmount();
    errorSpy.mockRestore();

    expect(messages.filter((message) => /\[[A-Z_]+\]/.test(message))).toEqual(
      [],
    );
  }, 120000);
});
