import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { AlertDialogAction } from "~/components/alert-dialog/AlertDialogAction/AlertDialogAction";
import buttonStyles from "~/components/button/Button.styles";
import { cn } from "~/utils";
import {
  dialogContextWrapper,
  fakeDialogContext,
} from "~tests/components/alert-dialog/test-utils";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";

function renderIn(
  ui: () => JSX.Element,
  overrides: Parameters<typeof fakeDialogContext>[0] = {},
) {
  return render(ui, {
    wrapper: dialogContextWrapper(fakeDialogContext(overrides)),
  });
}

describe("AlertDialogAction", () => {
  it("默认渲染 primary 按钮，带 alert 的 data-slot", () => {
    const { getByRole } = renderIn(() => (
      <AlertDialogAction>确认</AlertDialogAction>
    ));
    const action = getByRole("button", { name: "确认" });

    flush();

    expect(action.tagName).toBe("BUTTON");
    flush();
    expect(action).toHaveAttribute("data-slot", "alert-dialog-action");
    // AlertDialogAction 不覆盖 Button 的默认变体
    flush();
    expect(action).toHaveClass(
      ...cn(buttonStyles({ variant: "primary", size: "md" })).split(" "),
    );
  });

  it("点击时关闭对话框", () => {
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <AlertDialogAction>确认</AlertDialogAction>,
      { open: true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "确认" }));

    flush();

    expect(setOpen).toHaveBeenCalledTimes(1);
    flush();
    expect(setOpen).toHaveBeenCalledWith(false);
  });

  it("先转发用户自己的 onClick（带事件对象），再关闭对话框", () => {
    const onClick = vi.fn();
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <AlertDialogAction onClick={onClick}>确认</AlertDialogAction>,
      { open: true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "确认" }));

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(onClick.mock.calls[0][0]).toBeInstanceOf(MouseEvent);
    flush();
    expect(onClick.mock.invocationCallOrder[0]).toBeLessThan(
      setOpen.mock.invocationCallOrder[0],
    );
  });

  it("用户 onClick preventDefault 时不关闭", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <AlertDialogAction onClick={onClick}>确认</AlertDialogAction>,
      { open: true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "确认" }));
    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(setOpen).not.toHaveBeenCalled();
  });

  it("支持 Solid bound handler 数组（不会静默不执行）", () => {
    const handler = vi.fn();
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => (
        <AlertDialogAction onClick={[handler, { id: 7 }] as never}>
          确认
        </AlertDialogAction>
      ),
      { open: true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "确认" }));

    flush();

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ id: 7 }, expect.any(MouseEvent));
    expect(setOpen).toHaveBeenCalledWith(false);

    flush();
  });

  it("没有传 onClick 时点击不报错，仍然关闭", () => {
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <AlertDialogAction>确认</AlertDialogAction>,
      { open: true, setOpen },
    );

    flush();

    expect(() =>
      fireEvent.click(getByRole("button", { name: "确认" })),
    ).not.toThrow();
    flush();
    expect(setOpen).toHaveBeenCalledWith(false);
  });

  it("透传 variant/size 等 Button 属性", () => {
    const { getByRole } = renderIn(() => (
      <AlertDialogAction variant="destructive" size="lg">
        删除
      </AlertDialogAction>
    ));
    const action = getByRole("button", { name: "删除" });

    flush();

    expect(action).toHaveClass(
      ...cn(buttonStyles({ variant: "destructive", size: "lg" })).split(" "),
    );
    flush();
    expect(action).not.toHaveClass(
      ...cn(buttonStyles({ variant: "primary" })).split(" "),
    );
  });
});
