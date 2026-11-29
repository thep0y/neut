import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { Collapsible } from "~/components/collapsible/Collapsible/Collapsible";
import { useCollapsibleContext } from "~/components/collapsible/Collapsible/Collapsible.context";
import { flush } from "solid-js";

/** 读回 context 的探针：确认根组件把状态与回调下发给了子树 */
function Probe() {
  const ctx = useCollapsibleContext();
  return (
    <>
      <span data-testid="open">{String(ctx.open())}</span>
      <span data-testid="set-open-type">{typeof ctx.setOpen}</span>
      <span data-testid="content-id">{ctx.contentId}</span>
    </>
  );
}

describe("useCollapsibleContext", () => {
  it("在 Collapsible 内部返回根状态、setOpen 与稳定 contentId", () => {
    const onOpenChange = vi.fn();
    const { getByTestId } = render(() => (
      <Collapsible defaultOpen onOpenChange={onOpenChange}>
        <Probe />
      </Collapsible>
    ));

    flush();

    expect(getByTestId("open").textContent).toBe("true");
    flush();
    expect(getByTestId("set-open-type").textContent).toBe("function");
    flush();
    expect(getByTestId("content-id").textContent).toMatch(
      /^collapsible-content-/,
    );
  });

  it("没有 onOpenChange 时 context 仍可用", () => {
    const { getByTestId } = render(() => (
      <Collapsible>
        <Probe />
      </Collapsible>
    ));

    flush();

    expect(getByTestId("open").textContent).toBe("false");
    flush();
    expect(getByTestId("set-open-type").textContent).toBe("function");
  });

  it("脱离 Collapsible 使用时抛中文错误", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() => render(() => <Probe />)).toThrow(
      /useCollapsibleContext 必须用在 <Collapsible> 内部/,
    );

    error.mockRestore();
  });
});
