import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { AlertDialogOverlay } from "~/components/alert-dialog/AlertDialogOverlay/AlertDialogOverlay";
import {
  dialogContextWrapper,
  fakeDialogContext,
} from "~tests/components/alert-dialog/test-utils";
import { flush } from "solid-js";

/** AlertDialogOverlay 把 props 原样转给 DialogOverlay，后者多一个 dismissOnOverlayClick */
type OverlayProps = Parameters<typeof AlertDialogOverlay>[0] & {
  dismissOnOverlayClick?: boolean;
};

function renderOverlay(
  props: OverlayProps = {},
  overrides: Parameters<typeof fakeDialogContext>[0] = {},
) {
  return render(() => <AlertDialogOverlay {...props} />, {
    wrapper: dialogContextWrapper(fakeDialogContext(overrides)),
  });
}

function overlay(): HTMLElement {
  return document.querySelector(
    '[data-slot="alert-dialog-overlay"]',
  ) as HTMLElement;
}

describe("AlertDialogOverlay", () => {
  it("渲染带 alert data-slot 的装饰层，并保留 presentation 语义", () => {
    renderOverlay(undefined, { open: true, show: true });

    flush();

    expect(overlay()).toHaveAttribute("data-slot", "alert-dialog-overlay");
    flush();
    expect(overlay()).toHaveAttribute("role", "presentation");
    flush();
    expect(overlay()).toHaveAttribute("aria-hidden", "true");
  });

  it("data-open 跟随开关：打开 true、关闭 false", () => {
    const { unmount } = renderOverlay(undefined, { open: true, show: true });
    flush();
    expect(overlay()).toHaveAttribute("data-open", "true");

    unmount();
    renderOverlay(undefined, { open: false });
    flush();
    expect(overlay()).toBeNull();
  });

  it("默认点击遮罩不关闭（AlertDialog 默认必须显式选择）", () => {
    const setOpen = vi.fn();
    renderOverlay(undefined, { open: true, show: true, setOpen });

    fireEvent.click(overlay());

    flush();

    expect(setOpen).not.toHaveBeenCalled();
    flush();
    expect(overlay()).toBeInTheDocument();
  });

  it("显式 dismissOnOverlayClick=true 时点击遮罩关闭", () => {
    const setOpen = vi.fn();
    renderOverlay(
      { dismissOnOverlayClick: true },
      { open: true, show: true, setOpen },
    );

    fireEvent.click(overlay());

    flush();

    expect(setOpen).toHaveBeenCalledTimes(1);
    flush();
    expect(setOpen).toHaveBeenCalledWith(false);
  });

  it("dismissOnOverlayClick=false 时点击遮罩只转发用户 onClick，不关闭", () => {
    const onClick = vi.fn();
    const setOpen = vi.fn();
    renderOverlay(
      { onClick, dismissOnOverlayClick: false },
      { open: true, show: true, setOpen },
    );

    fireEvent.click(overlay());

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(setOpen).not.toHaveBeenCalled();
  });

  it("合并外部 class 与 classList，并透传其余属性", () => {
    renderOverlay(
      {
        class: ["my-overlay", { "is-dark": true }],
        "data-testid": "overlay-extra",
      } as OverlayProps,
      { open: true, show: true },
    );

    flush();

    expect(overlay()).toHaveClass("my-overlay");
    flush();
    expect(overlay()).toHaveClass("is-dark");
    flush();
    expect(overlay()).toHaveAttribute("data-testid", "overlay-extra");
  });
});
