import { render, renderHook } from "@solidjs/testing-library";
import { onSettled, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Tooltip } from "~/components/tooltip/Tooltip/Tooltip";
import { useTooltipContext } from "~/components/tooltip/Tooltip/Tooltip.context";
import type { TooltipContextValue } from "~/components/tooltip/Tooltip/Tooltip.types";
import { TooltipContent } from "~/components/tooltip/TooltipContent/TooltipContent";
import { TooltipTrigger } from "~/components/tooltip/TooltipTrigger/TooltipTrigger";

/**
 * Tooltip 根组件的 context 契约。
 *
 * 这里覆盖两条从 trigger/content 的公开交互走不到、但 context 明确承诺过的行为：
 * - 脱离 <Tooltip> 使用 useTooltipContext 时抛中文错误；
 * - `openImmediate` 在 disabled 时是空操作（trigger 的 onFocus 已经先挡了一层，
 *   所以这条守卫只能从 context 直接验证）。
 */
function Probe(props: { onReady: (ctx: TooltipContextValue) => void }) {
  const ctx = useTooltipContext("Probe");
  onSettled(() => {
    props.onReady(ctx);
  });
  return null;
}

async function renderConsumer(
  tooltipProps: { disabled?: boolean; defaultOpen?: boolean } = {},
  onOpenChange = vi.fn(),
) {
  let ctx: TooltipContextValue | undefined;
  const result = render(() => (
    <Tooltip
      disabled={tooltipProps.disabled}
      defaultOpen={tooltipProps.defaultOpen}
      onOpenChange={onOpenChange}
    >
      <TooltipTrigger>悬停我</TooltipTrigger>
      <TooltipContent>提示内容</TooltipContent>
      <Probe onReady={(value) => (ctx = value)} />
    </Tooltip>
  ));
  await Promise.resolve();
  return { ...result, ctx: ctx!, onOpenChange };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useTooltipContext - floating 清理", () => {
  it("关闭并卸载后清空 floating", async () => {
    const { ctx } = await renderConsumer({ defaultOpen: true });
    await vi.advanceTimersByTimeAsync(0);
    flush();
    expect(ctx.floating()).toBeDefined();

    ctx.closeImmediate();
    await vi.advanceTimersByTimeAsync(500);
    flush();

    expect(ctx.floating()).toBeUndefined();
  });
});

describe("useTooltipContext", () => {
  it("脱离 <Tooltip> 使用时抛中文错误", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    flush();

    expect(() => renderHook(() => useTooltipContext("TooltipContent"))).toThrow(
      "<TooltipContent> 必须渲染在 <Tooltip> 内部",
    );

    spy.mockRestore();
  });
});

describe("Tooltip context - pendingSlideFrom", () => {
  it("clearPendingSlideFrom 可安全清空（未设置/已消费后）", async () => {
    const { ctx } = await renderConsumer({});

    expect(ctx.pendingSlideFrom()).toBeUndefined();

    ctx.clearPendingSlideFrom();

    flush();

    expect(ctx.pendingSlideFrom()).toBeUndefined();
  });
});

describe("Tooltip context - openImmediate", () => {
  it("disabled 时 openImmediate 是空操作，不回调也不打开", async () => {
    const { ctx, onOpenChange } = await renderConsumer({ disabled: true });

    ctx.openImmediate();

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
    flush();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("未禁用时 openImmediate 跳过 openDelay 立即打开", async () => {
    const { ctx, onOpenChange } = await renderConsumer({});

    ctx.openImmediate();

    flush();

    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: expect.any(String) }),
    );
    flush();
    expect(document.querySelector('[role="tooltip"]')).toBeInTheDocument();
  });

  it("已打开时重复 openImmediate 只回调一次", async () => {
    const { ctx, onOpenChange } = await renderConsumer({});

    ctx.openImmediate();
    flush();
    ctx.openImmediate();

    flush();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });
});

describe("Tooltip context - requestClose", () => {
  it("从未打开时不会回调 false", async () => {
    const { ctx, onOpenChange } = await renderConsumer({});

    ctx.requestClose();
    await vi.advanceTimersByTimeAsync(200);

    flush();

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
