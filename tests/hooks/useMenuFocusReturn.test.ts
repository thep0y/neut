import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { useMenuFocusReturn } from "~/hooks/useMenuFocusReturn";

let created: HTMLElement[] = [];
afterEach(() => {
  for (const el of created) el.remove();
  created = [];
});

function buttonIn(parent?: HTMLElement) {
  const button = document.createElement("button");
  (parent ?? document.body).appendChild(button);
  if (!parent) created.push(button);
  return button;
}

describe("useMenuFocusReturn - 只收拢本次菜单内容里的焦点", () => {
  it("焦点在其他带 -content 后缀的区域时不抢回触发器", () => {
    const [open, setOpen] = createSignal(true);
    const trigger = buttonIn();
    const card = document.createElement("div");
    card.dataset.slot = "card-content";
    const inside = buttonIn(card);
    document.body.appendChild(card);
    created.push(card);
    const isInside = false;
    renderHook(() =>
      useMenuFocusReturn({
        open,
        finalFocus: () => true,
        trigger: () => trigger,
        isInsideContent: () => isInside,
      }),
    );
    flush();
    inside.focus();
    setOpen(false);
    flush();
    expect(document.activeElement).toBe(inside);
    expect(isInside).toBe(false);
  });

  it("焦点仍在关闭中的菜单内容时归还给触发器", () => {
    const [open, setOpen] = createSignal(true);
    const trigger = buttonIn();
    const menu = document.createElement("div");
    const inside = buttonIn(menu);
    document.body.appendChild(menu);
    created.push(menu);
    renderHook(() =>
      useMenuFocusReturn({
        open,
        finalFocus: () => true,
        trigger: () => trigger,
        isInsideContent: (active) => menu.contains(active),
      }),
    );
    flush();
    inside.focus();
    setOpen(false);
    flush();
    expect(document.activeElement).toBe(trigger);
  });
});
