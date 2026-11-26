import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { AlertDialogTitle } from "~/components/alert-dialog/AlertDialogTitle/AlertDialogTitle";
import {
  dialogContentWrapper,
  fakeDialogContentContext,
} from "~tests/components/alert-dialog/test-utils";
import { flush } from "solid-js";

function title(): HTMLElement {
  return document.querySelector(
    '[data-slot="alert-dialog-title"]',
  ) as HTMLElement;
}

describe("AlertDialogTitle", () => {
  it("渲染 h2 标题，带 data-slot 与唯一 id", () => {
    render(() => <AlertDialogTitle>标题</AlertDialogTitle>, {
      wrapper: dialogContentWrapper(fakeDialogContentContext()),
    });

    flush();

    expect(title().tagName).toBe("H2");
    flush();
    expect(title()).toHaveAttribute("data-slot", "alert-dialog-title");
    flush();
    expect(title()).toHaveTextContent("标题");
    flush();
    expect(title().id).not.toBe("");
  });

  it("挂载时把自己的 id 注册给 DialogContentContext（供 aria-labelledby）", () => {
    const ctx = fakeDialogContentContext();
    render(() => <AlertDialogTitle>标题</AlertDialogTitle>, {
      wrapper: dialogContentWrapper(ctx),
    });

    flush();

    expect(ctx.titleID()).toBe(title().id);
  });

  it("合并外部 class 与 classList，并透传其余属性", () => {
    render(
      () => (
        <AlertDialogTitle
          class={["my-title", { "is-large": true }]}
          data-testid="title-extra"
        >
          标题
        </AlertDialogTitle>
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
    expect(() =>
      render(() => <AlertDialogTitle>标题</AlertDialogTitle>),
    ).toThrow("useDialogContentContext 必须用在 <DialogContent> 内部");
  });
});
