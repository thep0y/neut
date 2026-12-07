import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { ToastActionButton } from "~/components/toast/Toast/ToastActionButton";
import { flush } from "solid-js";

function renderButton(
  props: Partial<Parameters<typeof ToastActionButton>[0]> = {},
) {
  const onClose = vi.fn();
  const onClick = vi.fn();
  const result = render(() => (
    <ToastActionButton
      action={{ label: "撤销", onClick }}
      variant="action"
      onClose={onClose}
      {...props}
    />
  ));

  const button = () =>
    result.container.querySelector("button") as HTMLButtonElement;

  return { ...result, onClose, onClick, button };
}

describe("ToastActionButton", () => {
  it("action 变体渲染 toast-action 插槽", () => {
    const { button } = renderButton({ variant: "action" });

    flush();

    expect(button()).toHaveAttribute("data-slot", "toast-action");
    flush();
    expect(button()).toHaveAttribute("type", "button");
    flush();
    expect(button()).toHaveTextContent("撤销");
  });

  it("cancel 变体渲染 toast-cancel 插槽", () => {
    const { button } = renderButton({ variant: "cancel" });

    flush();

    expect(button()).toHaveAttribute("data-slot", "toast-cancel");
  });

  it("点击先回调 onClick，再请求关闭", () => {
    const calls: string[] = [];
    const { button, onClose } = renderButton({
      action: {
        label: "撤销",
        onClick: () => {
          calls.push("onClick");
        },
      },
    });
    onClose.mockImplementation(() => {
      calls.push("onClose");
    });

    fireEvent.click(button());

    flush();

    expect(calls).toEqual(["onClick", "onClose"]);
  });

  it("action.onClick 支持 bound handler 数组", () => {
    const handler = vi.fn();
    const { button, onClose } = renderButton({
      action: {
        label: "撤销",
        onClick: [handler, { id: 9 }] as never,
      } as never,
    });

    fireEvent.click(button());
    flush();

    expect(handler).toHaveBeenCalledWith({ id: 9 }, expect.any(MouseEvent));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("onClick 调用 preventDefault 时不请求关闭", () => {
    const handler = vi.fn((event: MouseEvent) => event.preventDefault());
    const { button, onClose } = renderButton({
      action: { label: "撤销", onClick: handler },
    });

    fireEvent.click(button());

    flush();

    expect(handler).toHaveBeenCalledTimes(1);
    flush();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("没有 onClick 时点击仍请求关闭", () => {
    const { button, onClose } = renderButton({
      action: { label: "撤销" } as never,
    });

    fireEvent.click(button());

    flush();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("追加的 class 透传到按钮", () => {
    const { button } = renderButton({ class: "extra-class" });

    flush();

    expect(button()).toHaveClass("extra-class");
  });
});
