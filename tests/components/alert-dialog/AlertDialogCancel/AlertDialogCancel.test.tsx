import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { AlertDialogCancel } from "~/components/alert-dialog/AlertDialogCancel/AlertDialogCancel";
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

describe("AlertDialogCancel", () => {
  it("默认渲染 outline + md 的按钮，带 alert 的 data-slot", () => {
    const { getByRole } = renderIn(() => (
      <AlertDialogCancel>取消</AlertDialogCancel>
    ));
    const cancel = getByRole("button", { name: "取消" });

    flush();

    expect(cancel.tagName).toBe("BUTTON");
    flush();
    expect(cancel).toHaveAttribute("data-slot", "alert-dialog-cancel");
    flush();
    expect(cancel).toHaveClass(
      ...cn(buttonStyles({ variant: "outline", size: "md" })).split(" "),
    );
  });

  it("variant/size 显式 undefined 时仍用 outline + md", () => {
    const { getByRole } = renderIn(() => (
      <AlertDialogCancel variant={undefined} size={undefined}>
        取消
      </AlertDialogCancel>
    ));
    const cancel = getByRole("button", { name: "取消" });
    flush();

    expect(cancel).toHaveClass(
      ...cn(buttonStyles({ variant: "outline", size: "md" })).split(" "),
    );
  });

  it("支持 Solid bound handler 数组（不会静默不执行）", () => {
    const handler = vi.fn();
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => (
        <AlertDialogCancel onClick={[handler, { id: 7 }] as never}>
          取消
        </AlertDialogCancel>
      ),
      { open: true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "取消" }));

    flush();

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ id: 7 }, expect.any(MouseEvent));
    expect(setOpen).toHaveBeenCalledWith(false);

    flush();
  });

  it("用户 onClick preventDefault 时不关闭", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <AlertDialogCancel onClick={onClick}>取消</AlertDialogCancel>,
      { open: true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "取消" }));
    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(setOpen).not.toHaveBeenCalled();
  });

  it("用户传入的 variant/size 覆盖默认值", () => {
    const { getByRole } = renderIn(() => (
      <AlertDialogCancel variant="link" size="lg">
        取消
      </AlertDialogCancel>
    ));
    const cancel = getByRole("button", { name: "取消" });

    flush();

    expect(cancel).toHaveClass(
      ...cn(buttonStyles({ variant: "link", size: "lg" })).split(" "),
    );
    flush();
    expect(cancel).not.toHaveClass(
      ...cn(buttonStyles({ variant: "outline" })).split(" "),
    );
  });

  it("点击时关闭对话框", () => {
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <AlertDialogCancel>取消</AlertDialogCancel>,
      { open: true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "取消" }));

    flush();

    expect(setOpen).toHaveBeenCalledTimes(1);
    flush();
    expect(setOpen).toHaveBeenCalledWith(false);
  });

  it("先转发用户自己的 onClick，再关闭对话框（回归）", () => {
    // 此前这一行 `onClick={() => setOpen(false)}` 写在 {...merged} 之后，
    // 把调用方的 onClick 静默替换掉了（同级的 AlertDialogAction 会转发）
    const onClick = vi.fn();
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <AlertDialogCancel onClick={onClick}>取消</AlertDialogCancel>,
      { open: true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "取消" }));

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(setOpen).toHaveBeenCalledTimes(1);
    flush();
    expect(setOpen).toHaveBeenCalledWith(false);
  });

  it("用户 onClick 里读到的是真实按钮事件", () => {
    const seen: string[] = [];
    const { getByRole } = renderIn(
      () => (
        <AlertDialogCancel
          onClick={(event) => {
            // 事件形参在类型上是可选的；这里断言的是"用户回调确实收到了事件"
            if (!event) return;
            seen.push((event.currentTarget as HTMLElement).tagName);
          }}
        >
          取消
        </AlertDialogCancel>
      ),
      { open: true, setOpen: vi.fn() },
    );

    fireEvent.click(getByRole("button", { name: "取消" }));

    flush();

    expect(seen).toEqual(["BUTTON"]);
  });
});
