import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SheetTitle } from "~/components/sheet/SheetTitle/SheetTitle";
import {
  dialogContentWrapper,
  fakeDialogContentContext,
} from "~tests/components/sheet/test-utils";
import { flush } from "solid-js";

function title(): HTMLElement {
  return document.querySelector('[data-slot="sheet-title"]') as HTMLElement;
}

describe("SheetTitle", () => {
  it("渲染 h2 标题，带 data-slot 与唯一 id", () => {
    render(() => <SheetTitle>标题</SheetTitle>, {
      wrapper: dialogContentWrapper(fakeDialogContentContext()),
    });

    flush();

    expect(title().tagName).toBe("H2");
    flush();
    expect(title()).toHaveAttribute("data-slot", "sheet-title");
    flush();
    expect(title()).toHaveTextContent("标题");
    flush();
    expect(title().id).not.toBe("");
  });

  it("挂载时把自己的 id 注册给 DialogContentContext（供 aria-labelledby）", async () => {
    const ctx = fakeDialogContentContext();
    render(() => <SheetTitle>标题</SheetTitle>, {
      wrapper: dialogContentWrapper(ctx),
    });

    flush();
    await Promise.resolve();

    expect(ctx.titleID()).toBe(title().id);
  });

  it("合并外部 class 与 classList，并透传其余属性", () => {
    render(
      () => (
        <SheetTitle
          class={["my-title", { "is-large": true }]}
          data-testid="title-extra"
        >
          标题
        </SheetTitle>
      ),
      { wrapper: dialogContentWrapper(fakeDialogContentContext()) },
    );

    flush();

    expect(title()).toHaveClass("my-title");
    flush();
    expect(title()).toHaveClass("is-large");
    flush();
    expect(title()).toHaveAttribute("data-testid", "title-extra");
  });

  it("脱离 DialogContent 渲染时抛出上下文缺失错误", () => {
    flush();
    expect(() => render(() => <SheetTitle>标题</SheetTitle>)).toThrow(
      "useDialogContentContext 必须用在 <DialogContent> 内部",
    );
  });
});
