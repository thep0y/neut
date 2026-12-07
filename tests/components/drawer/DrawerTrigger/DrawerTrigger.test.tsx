import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { DrawerTrigger } from "~/components/drawer/DrawerTrigger/DrawerTrigger";
import {
  drawerContextWrapper,
  fakeDrawerContext,
} from "~tests/components/drawer/test-utils";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";

function renderIn(
  ui: () => JSX.Element,
  overrides: Parameters<typeof fakeDrawerContext>[0] = {},
) {
  return render(ui, {
    wrapper: drawerContextWrapper(fakeDrawerContext(overrides)),
  });
}

describe("DrawerTrigger - 渲染与多态", () => {
  it("默认渲染 button，带 data-slot 与 aria-haspopup", () => {
    const { getByRole } = renderIn(() => (
      <DrawerTrigger>打开抽屉</DrawerTrigger>
    ));
    const trigger = getByRole("button", { name: "打开抽屉" });

    flush();

    expect(trigger.tagName).toBe("BUTTON");
    flush();
    expect(trigger).toHaveAttribute("data-slot", "drawer-trigger");
    flush();
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("component 指定自定义标签时按该标签渲染并保留契约属性", () => {
    const { getByRole } = renderIn(() => (
      <DrawerTrigger component="a" href="#drawer">
        打开抽屉
      </DrawerTrigger>
    ));
    const trigger = getByRole("link", { name: "打开抽屉" });

    flush();

    expect(trigger.tagName).toBe("A");
    flush();
    expect(trigger).toHaveAttribute("data-slot", "drawer-trigger");
  });

  it("透传用户自己的 onClick，不被内部监听覆盖", () => {
    const onClick = vi.fn();
    const setOpen = vi.fn();
    const { getByText } = renderIn(
      () => (
        <DrawerTrigger component="div" onClick={onClick}>
          打开抽屉
        </DrawerTrigger>
      ),
      { setOpen },
    );

    fireEvent.click(getByText("打开抽屉"));

    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    flush();
    expect(setOpen).toHaveBeenCalledWith(
      true,
      "trigger-press",
      expect.any(MouseEvent),
    );
  });

  it("用户 onClick preventDefault 时不打开", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <DrawerTrigger onClick={onClick}>打开抽屉</DrawerTrigger>,
      { setOpen },
    );

    fireEvent.click(getByRole("button", { name: "打开抽屉" }));
    flush();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(setOpen).not.toHaveBeenCalled();
  });

  it("把元素通过 ref 交给调用方，并注册为 context 的 trigger", () => {
    const userRef = vi.fn();
    const setTrigger = vi.fn();
    const { getByRole } = renderIn(
      () => (
        <DrawerTrigger
          ref={(el) => {
            userRef(el);
          }}
        >
          打开抽屉
        </DrawerTrigger>
      ),
      { setTrigger },
    );
    const trigger = getByRole("button", { name: "打开抽屉" });

    flush();

    expect(userRef).toHaveBeenCalledWith(trigger);
    flush();
    expect(setTrigger).toHaveBeenCalledWith(trigger);
  });
});

describe("DrawerTrigger - trigger 注册清理", () => {
  it("卸载时只清除自己注册的元素", () => {
    let registered: HTMLElement | undefined;
    const setTrigger = vi.fn((el: HTMLElement | undefined) => {
      registered = el;
    });
    const { getByRole, unmount } = renderIn(
      () => <DrawerTrigger>打开抽屉</DrawerTrigger>,
      { trigger: () => registered, setTrigger },
    );
    const trigger = getByRole("button", { name: "打开抽屉" });
    flush();
    expect(setTrigger).toHaveBeenLastCalledWith(trigger);

    unmount();
    expect(setTrigger).toHaveBeenLastCalledWith(undefined);
  });
});

describe("DrawerTrigger - 开关状态", () => {
  it("关闭时 aria-expanded=false、data-state=closed，不输出 aria-controls", () => {
    const { getByRole } = renderIn(
      () => <DrawerTrigger>打开抽屉</DrawerTrigger>,
      { open: () => false },
    );
    const trigger = getByRole("button", { name: "打开抽屉" });

    flush();

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    flush();
    expect(trigger).toHaveAttribute("data-state", "closed");
    flush();
    expect(trigger).not.toHaveAttribute("aria-controls");
  });

  it("打开时 aria-expanded=true、data-state=open，aria-controls 指向 contentId", () => {
    const { getByRole } = renderIn(
      () => <DrawerTrigger>打开抽屉</DrawerTrigger>,
      { open: () => true, contentId: "drawer-content-42" },
    );
    const trigger = getByRole("button", { name: "打开抽屉" });

    flush();

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    flush();
    expect(trigger).toHaveAttribute("data-state", "open");
    flush();
    expect(trigger).toHaveAttribute("aria-controls", "drawer-content-42");
  });

  it("点击时打开抽屉，reason=trigger-press", () => {
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <DrawerTrigger>打开抽屉</DrawerTrigger>,
      { setOpen },
    );

    fireEvent.click(getByRole("button", { name: "打开抽屉" }));

    flush();

    expect(setOpen).toHaveBeenCalledTimes(1);
    flush();
    expect(setOpen).toHaveBeenCalledWith(
      true,
      "trigger-press",
      expect.any(MouseEvent),
    );
  });

  it("已打开时点击不再重复打开", () => {
    const setOpen = vi.fn();
    const { getByRole } = renderIn(
      () => <DrawerTrigger>打开抽屉</DrawerTrigger>,
      { open: () => true, setOpen },
    );

    fireEvent.click(getByRole("button", { name: "打开抽屉" }));

    flush();

    expect(setOpen).not.toHaveBeenCalled();
  });
});
