import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { ContextMenuPortal } from "~/components/context-menu/ContextMenuPortal/ContextMenuPortal";
import { ContextMenu } from "~/components/context-menu/ContextMenu/ContextMenu";
import { ContextMenuContent } from "~/components/context-menu/ContextMenuContent/ContextMenuContent";
import { ContextMenuItem } from "~/components/context-menu/ContextMenuItem/ContextMenuItem";
import { ContextMenuTrigger } from "~/components/context-menu/ContextMenuTrigger/ContextMenuTrigger";
import { waitForMount } from "../test-utils";
import { flush } from "solid-js";

describe("ContextMenuPortal", () => {
  it("默认把子节点挂到 body", () => {
    const { container } = render(() => (
      <ContextMenuPortal>
        <span data-x="portaled">浮层内容</span>
      </ContextMenuPortal>
    ));

    const portaled = document.querySelector('[data-x="portaled"]')!;
    flush();
    expect(portaled).toBeInTheDocument();
    flush();
    expect(portaled).toHaveTextContent("浮层内容");
    flush();
    expect(container.contains(portaled)).toBe(false);
  });

  it("container 指定挂载目标", () => {
    const target = document.createElement("section");
    document.body.appendChild(target);

    render(() => (
      <ContextMenuPortal container={target}>
        <span data-x="portaled">浮层内容</span>
      </ContextMenuPortal>
    ));

    const portaled = document.querySelector('[data-x="portaled"]')!;
    flush();
    expect(target.contains(portaled)).toBe(true);
  });

  it("包裹 ContextMenuContent 时浮层同样挂到指定容器（回归）", async () => {
    const target = document.createElement("section");
    document.body.appendChild(target);

    render(() => (
      <ContextMenu defaultOpen>
        <ContextMenuTrigger>区域</ContextMenuTrigger>
        <ContextMenuPortal container={target}>
          <ContextMenuContent>
            <ContextMenuItem>项</ContextMenuItem>
          </ContextMenuContent>
        </ContextMenuPortal>
      </ContextMenu>
    ));
    await waitForMount();
    flush();

    const content = document.querySelector(
      '[data-slot="context-menu-content"]',
    );
    expect(content).not.toBeNull();
    expect(target.contains(content)).toBe(true);
  });
});
