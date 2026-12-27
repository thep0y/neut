import { fireEvent } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DropdownMenuItem } from "~/components/dropdown-menu/DropdownMenuItem/DropdownMenuItem";
import { renderOpenMenu, slot, slots, waitForMount } from "../test-utils";
import { flush } from "solid-js";

describe("DropdownMenuItem - 字符导航", () => {
  it("label 属性优先于子节点文本参与匹配", async () => {
    renderOpenMenu(() => (
      <>
        <DropdownMenuItem label="zeta">第一个</DropdownMenuItem>
        <DropdownMenuItem>第二个</DropdownMenuItem>
      </>
    ));
    await waitForMount();

    fireEvent.keyDown(slot("dropdown-menu-content")!, { key: "z" });

    const items = slots("dropdown-menu-item");
    flush();
    expect(items[0]).toHaveAttribute("data-highlighted", "");
    flush();
    expect(items[1]).not.toHaveAttribute("data-highlighted");
  });

  it("没有 label 时回退到子节点文本匹配", async () => {
    renderOpenMenu(() => (
      <>
        <DropdownMenuItem>苹果</DropdownMenuItem>
        <DropdownMenuItem>香蕉</DropdownMenuItem>
      </>
    ));
    await waitForMount();

    fireEvent.keyDown(slot("dropdown-menu-content")!, { key: "香" });

    flush();

    expect(slots("dropdown-menu-item")[1]).toHaveAttribute(
      "data-highlighted",
      "",
    );
  });
});

describe("DropdownMenuItem - 点击", () => {
  it("onClick 支持 bound handler 数组", async () => {
    const handler = vi.fn();
    renderOpenMenu(() => (
      <DropdownMenuItem onClick={[handler, { id: 1 }] as never}>
        复制
      </DropdownMenuItem>
    ));
    await waitForMount();

    fireEvent.click(slot("dropdown-menu-item")!);
    flush();

    expect(handler).toHaveBeenCalledWith({ id: 1 }, expect.any(MouseEvent));
  });
});

describe("DropdownMenuItem - 指针回调组合（回归）", () => {
  it("传入 onPointerEnter / onPointerMove 时仍执行内部高亮", async () => {
    const onPointerEnter = vi.fn();
    const onPointerMove = vi.fn();
    renderOpenMenu(() => (
      <DropdownMenuItem
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
      >
        复制
      </DropdownMenuItem>
    ));
    await waitForMount();

    fireEvent.pointerMove(slot("dropdown-menu-item")!);
    flush();
    expect(onPointerMove).toHaveBeenCalledTimes(1);
    expect(slot("dropdown-menu-item")!).toHaveAttribute("data-highlighted", "");

    fireEvent.pointerEnter(slot("dropdown-menu-item")!);
    flush();
    expect(onPointerEnter).toHaveBeenCalledTimes(1);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});
