import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextMenu } from "~/components/context-menu/ContextMenu/ContextMenu";
import { ContextMenuCheckboxItem } from "~/components/context-menu/ContextMenuCheckboxItem/ContextMenuCheckboxItem";
import { ContextMenuContent } from "~/components/context-menu/ContextMenuContent/ContextMenuContent";
import { ContextMenuGroup } from "~/components/context-menu/ContextMenuGroup/ContextMenuGroup";
import { ContextMenuItem } from "~/components/context-menu/ContextMenuItem/ContextMenuItem";
import { ContextMenuLabel } from "~/components/context-menu/ContextMenuLabel/ContextMenuLabel";
import { ContextMenuRadioGroup } from "~/components/context-menu/ContextMenuRadioGroup/ContextMenuRadioGroup";
import { ContextMenuRadioItem } from "~/components/context-menu/ContextMenuRadioItem/ContextMenuRadioItem";
import { ContextMenuSeparator } from "~/components/context-menu/ContextMenuSeparator/ContextMenuSeparator";
import { ContextMenuShortcut } from "~/components/context-menu/ContextMenuShortcut/ContextMenuShortcut";
import { ContextMenuSub } from "~/components/context-menu/ContextMenuSub/ContextMenuSub";
import { ContextMenuSubContent } from "~/components/context-menu/ContextMenuSubContent/ContextMenuSubContent";
import { ContextMenuSubTrigger } from "~/components/context-menu/ContextMenuSubTrigger/ContextMenuSubTrigger";
import { ContextMenuTrigger } from "~/components/context-menu/ContextMenuTrigger/ContextMenuTrigger";
import { slot, slots, waitForMount } from "./test-utils";

function trigger(): HTMLElement {
  return slot("context-menu-trigger")!;
}

function content(): HTMLElement | null {
  return slot("context-menu-content");
}

function menuItems(): HTMLElement[] {
  return slots("context-menu-item");
}

/** 完整菜单树：覆盖分组、勾选、单选、快捷键、子菜单的真实组合 */
function renderFullMenu(rootProps: Record<string, unknown> = {}) {
  const onCheckedChange = vi.fn();
  const onValueChange = vi.fn();
  render(() => (
    <ContextMenu {...rootProps}>
      <ContextMenuTrigger>右键区域</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuGroup>
          <ContextMenuLabel>操作</ContextMenuLabel>
          <ContextMenuItem>
            复制
            <ContextMenuShortcut>⌘C</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem inset variant="destructive">
            删除
          </ContextMenuItem>
        </ContextMenuGroup>
        <ContextMenuSeparator />
        <ContextMenuCheckboxItem
          defaultChecked
          onCheckedChange={onCheckedChange}
        >
          显示书签栏
        </ContextMenuCheckboxItem>
        <ContextMenuRadioGroup defaultValue="a" onValueChange={onValueChange}>
          <ContextMenuLabel>外观</ContextMenuLabel>
          <ContextMenuRadioItem value="a">浅色</ContextMenuRadioItem>
          <ContextMenuRadioItem value="b">深色</ContextMenuRadioItem>
        </ContextMenuRadioGroup>
      </ContextMenuContent>
    </ContextMenu>
  ));
  return { onCheckedChange, onValueChange };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ContextMenu 集成 - 无锚点", () => {
  it("defaultOpen 且连触发器都没有时不渲染菜单", () => {
    render(() => (
      <ContextMenu defaultOpen>
        <ContextMenuContent>
          <ContextMenuItem>复制</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ));

    flush();

    expect(content()).toBeNull();
  });

  it("受控 open=true 且没有触发器时不渲染菜单", () => {
    render(() => (
      <ContextMenu open>
        <ContextMenuContent>
          <ContextMenuItem>复制</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ));

    flush();

    expect(content()).toBeNull();
  });
});

describe("ContextMenu 集成 - ARIA", () => {
  it("menu 通过 aria-labelledby 关联触发器，并带 orientation", async () => {
    renderFullMenu({ defaultOpen: true });
    await waitForMount();
    flush();

    const menu = content()!;
    expect(menu).toHaveAttribute("role", "menu");
    expect(menu).toHaveAttribute("aria-labelledby", trigger().id);
    expect(trigger().id).toMatch(/^context-menu-trigger-/);
    flush();
    expect(menu).toHaveAttribute("aria-orientation", "vertical");
  });

  it("horizontal 菜单输出 aria-orientation=horizontal", async () => {
    renderFullMenu({ defaultOpen: true, orientation: "horizontal" });
    await waitForMount();
    flush();

    expect(content()).toHaveAttribute("aria-orientation", "horizontal");
  });

  it("禁用菜单输出 aria-disabled", async () => {
    renderFullMenu({ defaultOpen: true, disabled: true });
    await waitForMount();
    flush();

    expect(content()).toHaveAttribute("aria-disabled", "true");
  });
});

describe("ContextMenu 集成 - 打开、导航与关闭", () => {
  it("右键打开、方向键导航、Enter 激活后关闭并把焦点还给触发器", async () => {
    renderFullMenu();
    fireEvent.contextMenu(trigger(), { clientX: 10, clientY: 20 });
    await waitForMount();

    flush();

    expect(content()).toBeInTheDocument();
    const popup = content()!;
    flush();
    expect(popup).toHaveAttribute("aria-activedescendant", menuItems()[0]!.id);

    fireEvent.keyDown(popup, { key: "ArrowDown" });
    flush();
    expect(popup).toHaveAttribute("aria-activedescendant", menuItems()[1]!.id);

    fireEvent.keyDown(popup, { key: "ArrowUp" });
    flush();
    expect(popup).toHaveAttribute("aria-activedescendant", menuItems()[0]!.id);

    fireEvent.keyDown(popup, { key: "Enter" });

    flush();

    expect(content()).toBeNull();
    flush();
    expect(document.activeElement).toBe(trigger());
  });

  it("Escape 从根菜单关闭", async () => {
    const onOpenChange = vi.fn();
    renderFullMenu({ onOpenChange });
    fireEvent.contextMenu(trigger());
    await waitForMount();

    fireEvent.keyDown(content()!, { key: "Escape" });

    flush();

    expect(content()).toBeNull();
    flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
  });

  it("Tab 关闭菜单但不阻止浏览器移动焦点", async () => {
    renderFullMenu();
    fireEvent.contextMenu(trigger());
    await waitForMount();

    const notPrevented = fireEvent.keyDown(content()!, { key: "Tab" });

    flush();

    expect(content()).toBeNull();
    // dispatchEvent 返回 false 表示 preventDefault 被调用；Tab 不能被吞掉
    flush();
    expect(notPrevented).toBe(true);
    flush();
    expect(document.activeElement).toBe(trigger());
  });

  it("点击菜单外部关闭且焦点不回触发器", async () => {
    renderFullMenu();
    fireEvent.contextMenu(trigger());
    await waitForMount();

    fireEvent.pointerDown(document.body, { button: 0 });

    flush();

    expect(content()).toBeNull();
    flush();
    expect(document.activeElement).not.toBe(trigger());
  });

  it("点击菜单内部不关闭", async () => {
    renderFullMenu();
    fireEvent.contextMenu(trigger());
    await waitForMount();

    fireEvent.pointerDown(slot("context-menu-group")!, { button: 0 });

    flush();

    expect(content()).toBeInTheDocument();
  });
});

describe("ContextMenu 集成 - 结构、ARIA 与状态", () => {
  it("分组、标签、分隔线与快捷键结构正确", async () => {
    renderFullMenu();
    fireEvent.contextMenu(trigger());
    await waitForMount();

    const group = slot("context-menu-group")!;
    const label = slot("context-menu-label")!;
    flush();
    expect(group).toHaveAttribute("aria-labelledby", label.id);

    flush();

    expect(slot("context-menu-separator")).toHaveAttribute("role", "separator");
    flush();
    expect(slot("context-menu-shortcut")).toHaveTextContent("⌘C");

    flush();

    expect(menuItems()[0]).toHaveAttribute("data-variant", "default");
    flush();
    expect(menuItems()[1]).toHaveAttribute("data-variant", "destructive");
    flush();
    expect(menuItems()[1]).toHaveAttribute("data-inset", "");
  });

  it("复选项勾选后菜单保持打开，单选项互斥选择", async () => {
    const { onCheckedChange, onValueChange } = renderFullMenu();
    fireEvent.contextMenu(trigger());
    await waitForMount();

    const checkbox = slot("context-menu-checkbox-item")!;
    flush();
    expect(checkbox).toHaveAttribute("aria-checked", "true");

    fireEvent.click(checkbox);
    flush();
    expect(checkbox).toHaveAttribute("aria-checked", "false");
    flush();
    expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
    flush();
    expect(content()).toBeInTheDocument();

    const radios = slots("context-menu-radio-item");
    fireEvent.click(radios[1]!);

    flush();

    expect(radios[0]).toHaveAttribute("aria-checked", "false");
    flush();
    expect(radios[1]).toHaveAttribute("aria-checked", "true");
    flush();
    expect(onValueChange).toHaveBeenCalledWith("b", expect.anything());
    flush();
    expect(content()).toBeInTheDocument();
  });

  it("受控根：交互只回调，外部信号回写驱动 UI", async () => {
    const onOpenChange = vi.fn();
    const [open, setOpen] = createSignal(false);
    render(() => (
      <ContextMenu open={open()} onOpenChange={onOpenChange}>
        <ContextMenuTrigger>区域</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>复制</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ));

    fireEvent.contextMenu(trigger());
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(content()).toBeNull();

    setOpen(true);
    flush();
    expect(content()).toBeInTheDocument();

    setOpen(false);
    flush();
    expect(content()).toBeNull();
  });
});

describe("ContextMenu 集成 - 子菜单", () => {
  function renderSubs(
    options: {
      onOpenA?: (open: boolean, details?: unknown) => void;
      onOpenB?: (open: boolean, details?: unknown) => void;
      defaultOpenA?: boolean;
      defaultOpenB?: boolean;
    } = {},
  ) {
    render(() => (
      <ContextMenu defaultOpen>
        <ContextMenuTrigger>区域</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuSub
            defaultOpen={options.defaultOpenA}
            onOpenChange={options.onOpenA}
          >
            <ContextMenuSubTrigger>A 更多</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>A-1</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSub
            defaultOpen={options.defaultOpenB}
            onOpenChange={options.onOpenB}
          >
            <ContextMenuSubTrigger>B 更多</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>B-1</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuItem>普通项</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ));
  }

  function subTriggers(): HTMLElement[] {
    return slots("context-menu-sub-trigger");
  }

  function subContents(): HTMLElement[] {
    return slots("context-menu-sub-content");
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("悬停打开子菜单，关闭后把焦点还回父浮层", async () => {
    renderSubs();
    await waitForMount();

    fireEvent.pointerEnter(subTriggers()[0]!);
    await vi.advanceTimersByTimeAsync(100);

    flush();

    expect(subContents()).toHaveLength(1);

    const [subTrigger] = subTriggers();
    fireEvent.keyDown(subContents()[0]!, { key: "Escape" });

    flush();

    expect(subContents()).toHaveLength(0);
    flush();
    expect(content()).toHaveAttribute("aria-activedescendant", subTrigger!.id);
    flush();
    expect(document.activeElement).toBe(content());
  });

  it("子菜单关闭后悬停父级普通项，高亮留在普通项而不是被旧触发器抢回", async () => {
    renderSubs();
    await waitForMount();
    fireEvent.click(subTriggers()[0]!);
    flush();
    expect(subContents()).toHaveLength(1);

    const plainItem = slots("context-menu-item")[0]!;
    fireEvent.pointerEnter(plainItem);
    flush();

    expect(subContents()).toHaveLength(0);
    expect(plainItem).toHaveAttribute("data-highlighted", "");
    expect(subTriggers()[0]).not.toHaveAttribute("data-highlighted");
    expect(content()).toHaveAttribute("aria-activedescendant", plainItem.id);
  });

  it("打开第二个子菜单时第一个以 sibling-open 关闭（兄弟互斥）", async () => {
    const onOpenA = vi.fn();
    renderSubs({ onOpenA });
    await waitForMount();

    fireEvent.click(subTriggers()[0]!);
    flush();
    expect(subContents()).toHaveLength(1);

    fireEvent.click(subTriggers()[1]!);

    flush();

    expect(subContents()).toHaveLength(1);
    flush();
    expect(onOpenA).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "sibling-open" }),
    );
  });

  it("defaultOpen 的子菜单被后续打开的兄弟以 sibling-open 关闭", async () => {
    const onOpenA = vi.fn();
    renderSubs({ defaultOpenA: true, onOpenA });
    await waitForMount();
    flush();

    expect(subContents()).toHaveLength(1);

    fireEvent.click(subTriggers()[1]!);
    flush();

    expect(subContents()).toHaveLength(1);
    flush();
    expect(onOpenA).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "sibling-open" }),
    );
    flush();
    expect(subTriggers()[1]).toHaveAttribute("aria-expanded", "true");
  });

  it("受控根外部关闭后，焦点从 body 还给触发器", async () => {
    const [open, setOpen] = createSignal(true);
    render(() => (
      <ContextMenu open={open()}>
        <ContextMenuTrigger>右键区域</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>复制</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ));
    await waitForMount();
    flush();

    const menu = content()!;
    menu.focus();

    setOpen(false);
    flush();

    expect(document.activeElement).toBe(trigger());
  });

  it("受控外部关闭且 finalFocus=false 时不抢焦点", async () => {
    const [open, setOpen] = createSignal(true);
    render(() => (
      <ContextMenu open={open()}>
        <ContextMenuTrigger>右键区域</ContextMenuTrigger>
        <ContextMenuContent finalFocus={false}>
          <ContextMenuItem>复制</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ));
    await waitForMount();
    flush();
    content()!.focus();

    setOpen(false);
    flush();

    expect(document.activeElement).not.toBe(trigger());
  });

  it("受控外部关闭时若焦点已在别处，不抢回触发器", async () => {
    const [open, setOpen] = createSignal(true);
    render(() => (
      <>
        <button type="button" data-testid="outside">
          外部
        </button>
        <ContextMenu open={open()}>
          <ContextMenuTrigger>右键区域</ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem>复制</ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </>
    ));
    await waitForMount();
    flush();

    const outside = document.querySelector<HTMLElement>(
      '[data-testid="outside"]',
    )!;
    outside.focus();
    setOpen(false);
    flush();

    expect(document.activeElement).toBe(outside);
  });

  it("触发器在外部关闭前被移除时不抛错", async () => {
    const [open, setOpen] = createSignal(true);
    render(() => (
      <ContextMenu open={open()}>
        <ContextMenuTrigger>右键区域</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>复制</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ));
    await waitForMount();
    flush();
    content()!.focus();
    trigger().remove();

    expect(() => {
      setOpen(false);
      flush();
    }).not.toThrow();
  });

  it("受控子菜单：点击只回调，外部信号回写驱动 UI", async () => {
    const onOpenChange = vi.fn();
    const [open, setOpen] = createSignal(false);
    render(() => (
      <ContextMenu defaultOpen>
        <ContextMenuTrigger>区域</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuSub open={open()} onOpenChange={onOpenChange}>
            <ContextMenuSubTrigger>更多</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>子项</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
        </ContextMenuContent>
      </ContextMenu>
    ));
    await waitForMount();

    fireEvent.click(subTriggers()[0]!);
    flush();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    flush();
    expect(subContents()).toHaveLength(0);

    setOpen(true);
    flush();
    expect(subContents()).toHaveLength(1);
  });
});

describe("ContextMenu 集成 - 子菜单 onOpenChange 取消", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("onOpenChange 里调用 details.cancel() 时不落状态，子菜单保持关闭", async () => {
    // Base UI 语义：先回调、detail.cancel() 时不写内部状态。
    // ContextMenuSub 的 `if (details.isCanceled) return;` 这一侧此前没有用例。
    const onOpenA = vi.fn((_open: boolean, details: { cancel: () => void }) => {
      details.cancel();
    });
    render(() => (
      <ContextMenu defaultOpen>
        <ContextMenuTrigger>区域</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuSub
            onOpenChange={onOpenA as unknown as (open: boolean) => void}
          >
            <ContextMenuSubTrigger>A 更多</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>A-1</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
        </ContextMenuContent>
      </ContextMenu>
    ));
    await waitForMount();

    const [subTrigger] = slots("context-menu-sub-trigger");
    fireEvent.pointerEnter(subTrigger!);
    await vi.advanceTimersByTimeAsync(100);

    flush();

    expect(onOpenA).toHaveBeenCalled();
    flush();
    expect(slots("context-menu-sub-content")).toHaveLength(0);
  });
});
