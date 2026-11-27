import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { SheetDescription } from "~/components/sheet/SheetDescription/SheetDescription";
import {
  dialogContentWrapper,
  fakeDialogContentContext,
} from "~tests/components/sheet/test-utils";
import { flush } from "solid-js";

function description(): HTMLElement {
  return document.querySelector(
    '[data-slot="sheet-description"]',
  ) as HTMLElement;
}

describe("SheetDescription", () => {
  it("渲染 p 描述，带 data-slot 与唯一 id", () => {
    render(() => <SheetDescription>描述</SheetDescription>, {
      wrapper: dialogContentWrapper(fakeDialogContentContext()),
    });

    flush();

    expect(description().tagName).toBe("P");
    flush();
    expect(description()).toHaveAttribute("data-slot", "sheet-description");
    flush();
    expect(description()).toHaveTextContent("描述");
    flush();
    expect(description().id).not.toBe("");
  });

  it("挂载时把自己的 id 注册给 DialogContentContext（供 aria-describedby）", async () => {
    const ctx = fakeDialogContentContext();
    render(() => <SheetDescription>描述</SheetDescription>, {
      wrapper: dialogContentWrapper(ctx),
    });

    flush();
    await Promise.resolve();

    expect(ctx.descriptionID()).toBe(description().id);
  });

  it("合并外部 class 与 classList，并透传其余属性", () => {
    render(
      () => (
        <SheetDescription
          class={["my-description", { "is-muted": true }]}
          data-testid="description-extra"
        >
          描述
        </SheetDescription>
      ),
      { wrapper: dialogContentWrapper(fakeDialogContentContext()) },
    );

    flush();

    expect(description()).toHaveClass("my-description");
    flush();
    expect(description()).toHaveClass("is-muted");
    flush();
    expect(description()).toHaveAttribute("data-testid", "description-extra");
  });

  it("脱离 DialogContent 渲染时抛出上下文缺失错误", () => {
    flush();
    expect(() =>
      render(() => <SheetDescription>描述</SheetDescription>),
    ).toThrow("useDialogContentContext 必须用在 <DialogContent> 内部");
  });
});
