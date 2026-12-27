import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ToastT } from "~/components/toast/Toast/Toast.types";
import { useToastLifecycle } from "~/components/toast/Toast/useToastLifecycle";

/**
 * `requestAnimationFrame` 默认换成同步实现：jsdom 的 rAF 依赖真实帧时钟，
 * 用例无法等到"确定的某一帧"，同步化后才能断言 open 的时机（TESTING.md §4.5）。
 */
function stubSyncRaf() {
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
}

function setup(toastInit: Partial<ToastT> = {}, toasterDuration?: number) {
  const [toast, setToast] = createSignal<ToastT>({
    id: "t1",
    title: "已保存",
    ...toastInit,
  });
  const onRemove = vi.fn();

  const hook = renderHook(() =>
    useToastLifecycle({
      toast,
      duration: () => toasterDuration,
      onRemove,
    }),
  );

  return { ...hook, setToast, onRemove };
}

beforeEach(() => {
  vi.useFakeTimers();
  stubSyncRaf();
});

describe("useToastLifecycle 进出场", () => {
  it("挂载后下一帧才进入 open", () => {
    const callbacks: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      callbacks.push(cb);
      return 1;
    });

    const { result } = setup();
    flush();
    expect(result.animationState()).toBe("closed");

    for (const callback of callbacks) callback(0);
    flush();
    expect(result.animationState()).toBe("open");
  });

  it("卸载时取消未执行的 rAF", () => {
    const cancel = vi.fn();
    vi.stubGlobal("requestAnimationFrame", () => 7);
    vi.stubGlobal("cancelAnimationFrame", cancel);

    const { cleanup } = setup();
    cleanup();

    flush();

    expect(cancel).toHaveBeenCalledWith(7);
  });

  it("尚未 open 时 close 是空操作（不回调、不排队移除）", () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);

    const { result, onRemove } = setup({ onDismiss: vi.fn() });
    result.close();

    vi.advanceTimersByTime(1000);
    flush();
    expect(result.animationState()).toBe("closed");
    flush();
    expect(onRemove).not.toHaveBeenCalled();
  });

  it("自动关闭早于入场 rAF 时，open 后立即收尾而不是永久停留", () => {
    const callbacks: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      callbacks.push(cb);
      return 1;
    });
    const onRemove = vi.fn();
    renderHook(() =>
      useToastLifecycle({
        toast: () => ({ id: "t1", title: "已保存" }),
        duration: () => 100,
        onRemove,
      }),
    );
    flush();

    vi.advanceTimersByTime(100);
    flush();

    for (const callback of callbacks) callback(0);
    flush();
    vi.advanceTimersByTime(200);
    flush();

    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("close 先回调 onDismiss，动画结束后再移除", () => {
    const onDismiss = vi.fn();
    const { result, onRemove } = setup({ onDismiss });

    result.close();

    flush();

    expect(result.animationState()).toBe("closed");
    flush();
    expect(onDismiss).toHaveBeenCalledWith(
      expect.objectContaining({ id: "t1" }),
    );

    vi.advanceTimersByTime(199);
    flush();
    expect(onRemove).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    flush();
    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("close 幂等：退场中重复调用不会重复回调", () => {
    const onDismiss = vi.fn();
    const { result, onRemove } = setup({ onDismiss });

    result.close();
    result.close();
    result.close();

    flush();

    expect(onDismiss).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(200);
    flush();
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});

describe("useToastLifecycle 外部 dismiss", () => {
  it("toast.delete 置位后退场并通知 onDismiss", () => {
    const onDismiss = vi.fn();
    const { result, setToast, onRemove } = setup({ onDismiss });

    flush();

    expect(result.animationState()).toBe("open");

    // 模拟列表里把该条标记为待删除
    setToast((prev) => ({ ...prev, delete: true }));

    flush();

    expect(onDismiss).toHaveBeenCalledTimes(1);
    flush();
    expect(result.animationState()).toBe("closed");

    vi.advanceTimersByTime(200);
    flush();
    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("挂载时已是 delete 状态也会退场", () => {
    const onDismiss = vi.fn();
    const { result } = setup({ delete: true, onDismiss });

    flush();

    expect(onDismiss).toHaveBeenCalledTimes(1);
    flush();
    expect(result.animationState()).toBe("closed");
  });
});

describe("useToastLifecycle 自动关闭", () => {
  it("默认 4000ms 后触发，且先回调 onAutoClose 再退场", () => {
    const onAutoClose = vi.fn();
    const { result, onRemove } = setup({ onAutoClose });

    vi.advanceTimersByTime(3999);
    flush();
    expect(onAutoClose).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    flush();
    expect(onAutoClose).toHaveBeenCalledWith(
      expect.objectContaining({ id: "t1" }),
    );
    flush();
    expect(result.animationState()).toBe("closed");

    vi.advanceTimersByTime(200);
    flush();
    expect(onRemove).toHaveBeenCalledWith("t1");
  });

  it("toast 级 duration 优先于 Toaster 级 duration", () => {
    const { result } = setup({ duration: 1000 }, 5000);

    vi.advanceTimersByTime(1000);
    flush();
    expect(result.animationState()).toBe("closed");
  });

  it("没有 toast 级 duration 时使用 Toaster 级 duration", () => {
    const { result } = setup({}, 1000);

    vi.advanceTimersByTime(999);
    flush();
    expect(result.animationState()).toBe("open");
    vi.advanceTimersByTime(1);
    flush();
    expect(result.animationState()).toBe("closed");
  });

  it.each([
    ["duration 为 Infinity", { duration: Infinity }],
    ["duration 为 0", { duration: 0 }],
    ["loading 类型", { type: "loading" as const }],
  ])("%s 时不安排自动关闭", (_name, toastInit) => {
    const onAutoClose = vi.fn();
    const { result } = setup({ ...toastInit, onAutoClose });

    vi.advanceTimersByTime(10_000);

    flush();

    expect(onAutoClose).not.toHaveBeenCalled();
    flush();
    expect(result.animationState()).toBe("open");
  });

  it.each([
    ["Toaster duration 为 Infinity", Infinity],
    ["Toaster duration 为 0", 0],
  ])("%s 时同样视为常驻", (_name, duration) => {
    const onAutoClose = vi.fn();
    const { result } = setup({ onAutoClose }, duration);

    flush();
    vi.advanceTimersByTime(10_000);

    flush();

    expect(onAutoClose).not.toHaveBeenCalled();
    flush();
    expect(result.animationState()).toBe("open");
  });

  it("pause 保存剩余时间，resume 从剩余时间继续", () => {
    const onAutoClose = vi.fn();
    const { result } = setup({ onAutoClose }, 1000);
    flush();

    vi.advanceTimersByTime(400);
    result.pause();
    vi.advanceTimersByTime(5000);
    flush();
    expect(onAutoClose).not.toHaveBeenCalled();

    result.resume();
    vi.advanceTimersByTime(599);
    flush();
    expect(onAutoClose).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    flush();
    expect(onAutoClose).toHaveBeenCalledTimes(1);
    flush();
    expect(result.animationState()).toBe("closed");
  });

  it("没有自动关闭计时器时 pause 是空操作", () => {
    const { result } = setup({ type: "loading" });
    flush();

    expect(() => result.pause()).not.toThrow();
  });

  it("loading toast 在 pause 后 resume 不会用 0ms 定时器误触发关闭", () => {
    const onAutoClose = vi.fn();
    const { result } = setup({ type: "loading", onAutoClose });
    flush();

    result.pause("hover");
    expect(() => result.resume("hover")).not.toThrow();
    vi.advanceTimersByTime(10_000);
    flush();

    expect(onAutoClose).not.toHaveBeenCalled();
    expect(result.animationState()).toBe("open");
  });

  it("暂停期间改成常驻后，resume 不会沿用旧计时器关闭 toast", () => {
    const onAutoClose = vi.fn();
    const { result, setToast } = setup({ onAutoClose }, 1000);
    flush();

    result.pause("hover");
    setToast({
      id: "t1",
      title: "改为常驻",
      duration: Infinity,
      onAutoClose,
    });
    flush();
    result.resume("hover");
    vi.advanceTimersByTime(10_000);
    flush();

    expect(onAutoClose).not.toHaveBeenCalled();
    expect(result.animationState()).toBe("open");
  });

  it("重复 pause 不会重复扣减，未暂停时 resume 是空操作", () => {
    const onAutoClose = vi.fn();
    const { result } = setup({ onAutoClose }, 1000);
    flush();

    result.pause();
    result.pause();
    result.resume();
    result.resume();
    vi.advanceTimersByTime(1000);
    flush();

    expect(onAutoClose).toHaveBeenCalledTimes(1);
  });

  it("多个暂停源独立：hover 恢复后若 focus 仍暂停，计时器不启动", () => {
    const onAutoClose = vi.fn();
    const { result } = setup({ onAutoClose }, 1000);
    flush();

    result.pause("hover");
    result.pause("focus");
    vi.advanceTimersByTime(5000);
    flush();
    expect(onAutoClose).not.toHaveBeenCalled();

    // 指针离开，但焦点仍在 toast 内：仍处于暂停。
    result.resume("hover");
    vi.advanceTimersByTime(5000);
    flush();
    expect(onAutoClose).not.toHaveBeenCalled();

    // 最后一个暂停源释放：从剩余时间（约 1s）继续。
    result.resume("focus");
    vi.advanceTimersByTime(1000);
    flush();
    expect(onAutoClose).toHaveBeenCalledTimes(1);
  });

  it("页面隐藏时暂停，恢复可见后继续", () => {
    const onAutoClose = vi.fn();
    setup({ onAutoClose }, 1000);
    flush();

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(3000);
    flush();
    expect(onAutoClose).not.toHaveBeenCalled();

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(1000);
    flush();
    expect(onAutoClose).toHaveBeenCalledTimes(1);
  });

  it("挂载时页面已经隐藏，也能暂停并等到可见后继续", () => {
    const onAutoClose = vi.fn();
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    try {
      setup({ onAutoClose }, 1000);
      flush();

      vi.advanceTimersByTime(5000);
      flush();
      expect(onAutoClose).not.toHaveBeenCalled();

      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: false,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      vi.advanceTimersByTime(1000);
      flush();
      expect(onAutoClose).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: false,
      });
    }
  });

  it("退场计时器在卸载时被清理", () => {
    const onDismiss = vi.fn();
    const { result, cleanup, onRemove } = setup({ onDismiss });

    result.close();
    flush();
    expect(onDismiss).toHaveBeenCalledTimes(1);

    cleanup();
    vi.advanceTimersByTime(1000);
    flush();

    expect(onRemove).not.toHaveBeenCalled();
  });

  it("卸载时清理自动关闭计时器", () => {
    const onAutoClose = vi.fn();
    const { cleanup, onRemove } = setup({ onAutoClose }, 1000);

    cleanup();
    vi.advanceTimersByTime(10_000);

    flush();

    expect(onAutoClose).not.toHaveBeenCalled();
    flush();
    expect(onRemove).not.toHaveBeenCalled();
  });
});

describe("useToastLifecycle - 暂停期间数据更新", () => {
  it("暂停中 toast 数据变化不会重新排计时器，恢复后从新 duration 继续", () => {
    const onAutoClose = vi.fn();
    const { result, setToast } = setup({ onAutoClose }, 1000);
    flush();

    result.pause("hover");
    setToast({ id: "t1", title: "更新后", duration: 2000, onAutoClose });
    vi.advanceTimersByTime(5000);
    flush();
    expect(onAutoClose).not.toHaveBeenCalled();

    // 暂停源仍在：effect 不应重新排计时器。
    result.resume("hover");
    vi.advanceTimersByTime(2000);
    flush();
    expect(onAutoClose).toHaveBeenCalledTimes(1);
  });
});

describe("useToastLifecycle - 同 id 复活", () => {
  it("退场中把 delete 改回 false 会撤销关闭并重新 open", () => {
    const onDismiss = vi.fn();
    const onRemove = vi.fn();
    const { result, setToast } = setup({ onDismiss });
    flush();

    setToast({ id: "t1", title: "已保存", delete: true, onDismiss });
    vi.advanceTimersByTime(100);
    flush();
    expect(result.animationState()).toBe("closed");
    expect(onDismiss).toHaveBeenCalledTimes(1);

    setToast({ id: "t1", title: "复活", delete: false, onDismiss });
    flush();
    expect(result.animationState()).toBe("open");

    vi.advanceTimersByTime(200);
    flush();
    expect(onRemove).not.toHaveBeenCalled();
  });
});

describe("useToastLifecycle - 退场动画结束", () => {
  it("completeExit 立即移除，且 200ms 兜底不会重复移除", () => {
    const { result, onRemove } = setup({}, 1000);
    flush();

    result.close();
    flush();
    result.completeExit();
    flush();

    expect(onRemove).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(200);
    flush();
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("打开状态下 completeExit 是空操作", () => {
    const { result, onRemove } = setup({}, 1000);
    flush();

    result.completeExit();
    flush();

    expect(onRemove).not.toHaveBeenCalled();
  });
});
