import { fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { useToastSwipe } from "~/components/toast/Toast/useToastSwipe";

/**
 * useToastSwipe 生命周期：window 级指针监听必须挂在组件 owner 上，
 * 卸载后不能再回调 onDismiss；正常滑动仍能关闭。
 */
function Harness(props: { onDismiss: () => void; enabled?: boolean }) {
  const swipe = useToastSwipe({
    enabled: () => props.enabled ?? true,
    directions: () => ["left"],
    onDismiss: props.onDismiss,
  });

  return (
    <div
      data-testid="toast"
      onPointerDown={swipe.onPointerDown}
      style={swipe.style()}
    />
  );
}

function toastEl(): HTMLElement {
  return document.querySelector('[data-testid="toast"]') as HTMLElement;
}

describe("useToastSwipe - 触发与清理", () => {
  it("向左拖过阈值后松手触发 onDismiss", () => {
    const onDismiss = vi.fn();
    render(() => <Harness onDismiss={onDismiss} />);

    fireEvent.pointerDown(toastEl(), {
      pointerId: 1,
      button: 0,
      clientX: 100,
      clientY: 0,
    });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 40, clientY: 0 });
    flush();
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 40, clientY: 0 });
    flush();

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("卸载后再松手不会再回调 onDismiss", () => {
    const onDismiss = vi.fn();
    const { unmount } = render(() => <Harness onDismiss={onDismiss} />);

    fireEvent.pointerDown(toastEl(), {
      pointerId: 1,
      button: 0,
      clientX: 100,
      clientY: 0,
    });
    flush();
    unmount();
    flush();

    window.dispatchEvent(
      new PointerEvent("pointerup", { pointerId: 1, clientX: 40, clientY: 0 }),
    );
    flush();

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("方向不在白名单时整次手势作废", () => {
    const onDismiss = vi.fn();
    render(() => <Harness onDismiss={onDismiss} />);

    fireEvent.pointerDown(toastEl(), {
      pointerId: 1,
      button: 0,
      clientX: 100,
      clientY: 0,
    });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 160, clientY: 0 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 160, clientY: 0 });
    flush();

    expect(onDismiss).not.toHaveBeenCalled();
  });
});
