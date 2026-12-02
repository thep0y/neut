import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { ContextMenuSeparator } from "~/components/context-menu/ContextMenuSeparator/ContextMenuSeparator";
import { slot } from "../test-utils";
import { flush } from "solid-js";

describe("ContextMenuSeparator", () => {
  it("默认水平分隔线：role=separator + aria-orientation=horizontal", () => {
    render(() => <ContextMenuSeparator />);

    const separator = slot("context-menu-separator")!;
    flush();
    expect(separator).toHaveAttribute("role", "separator");
    flush();
    expect(separator).toHaveAttribute("aria-orientation", "horizontal");
    flush();
    expect(separator).toHaveAttribute("data-slot", "context-menu-separator");
    flush();
    expect(separator).toHaveAttribute("data-orientation", "horizontal");
  });

  it("orientation=vertical 时同步到 aria 与 data 属性", () => {
    render(() => <ContextMenuSeparator orientation="vertical" />);

    const separator = slot("context-menu-separator")!;
    flush();
    expect(separator).toHaveAttribute("aria-orientation", "vertical");
    flush();
    expect(separator).toHaveAttribute("data-vertical", "");
  });

  it("class 合并、原生属性透传", () => {
    render(() => <ContextMenuSeparator class="my-separator" data-x="1" />);

    const separator = slot("context-menu-separator")!;
    flush();
    expect(separator.className).toContain("my-separator");
    flush();
    expect(separator.className).toContain("-mx-1");
    flush();
    expect(separator).toHaveAttribute("data-x", "1");
  });
});
