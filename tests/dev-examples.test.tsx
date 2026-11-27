import { describe, expect, it, vi } from "vitest";
import { render } from "@solidjs/testing-library";
import { Show, flush } from "solid-js";
import type { Section } from "../dev/examples/shared";

/**
 * dev playground 冒烟测试。
 *
 * 单元测试覆盖的是组件路径，而 dev 示例是最接近"用户实际用法"的调用面：
 * 示例里会传 dynamic 值、写 explanatory 组件、组合多个 provider。
 * 这里把 `dev/examples/*` 的每个 Section 都渲染一遍，捕获 Solid 2 的
 * dev 诊断（如 STRICT_READ_UNTRACKED）与渲染异常——控制台警告必须为零。
 */
const modules = import.meta.glob("../dev/examples/*.tsx", {
  eager: true,
}) as Record<string, Record<string, unknown>>;

function collectSections(mod: Record<string, unknown>): Section[] {
  for (const value of Object.values(mod)) {
    if (
      Array.isArray(value) &&
      value.length > 0 &&
      typeof (value[0] as Section)?.component === "function"
    ) {
      return value as Section[];
    }
  }
  return [];
}

describe("dev playground 示例", () => {
  it("全部示例可渲染且不产生任何 Solid 诊断", async () => {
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
      for (const [path, mod] of Object.entries(modules)) {
        for (const section of collectSections(mod)) {
          try {
            const view = render(() => (
              <Show when={true}>
                <section.component />
              </Show>
            ));
            flush();
            await Promise.resolve();
            await Promise.resolve();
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

    // Solid 诊断统一以 [CODE] 开头（例如 [STRICT_READ_UNTRACKED]）
    const diagnostics = messages.filter((message) =>
      /\[[A-Z_]+\]/.test(message),
    );

    expect(failures).toEqual([]);
    expect(rendered).toBeGreaterThan(0);
    expect(diagnostics).toEqual([]);
  }, 300000);
});
