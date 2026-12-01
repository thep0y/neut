import type { ResizableOrientation } from "../resizable.types";

interface HandleDragContext {
  orientation: () => ResizableOrientation;
  isRtl: () => boolean;
  /** 沿主轴的可拖拽长度（px），用于 px → % 换算 */
  groupSizePx: () => number;
  resolveAdjacent: (
    handle: HTMLElement,
  ) => { prevSize: number; total: number } | undefined;
  setAdjacentSize: (handle: HTMLElement, targetPrevSize: number) => void;
  beginDrag: () => void;
  endDrag: () => void;
  commitLayout: () => void;
}

interface HandleDragOptions {
  disabled: () => boolean;
  onDragging?: (dragging: boolean) => void;
}

interface HandleDragHandlers {
  onPointerDown: (event: PointerEvent) => void;
  onPointerMove: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
  onPointerCancel: (event: PointerEvent) => void;
  onLostPointerCapture: (event: PointerEvent) => void;
  /** 卸载时调用：取消尚未落地的帧 */
  dispose: () => void;
}

interface DragState {
  pointerId: number;
  handle: HTMLElement;
  startCoordinate: number;
  startPrevSize: number;
  /** 拖拽起点的 group 主轴长度；拖拽期间布局在变，不能每帧重读（强制 layout） */
  groupSizePx: number;
  /** 横向 RTL 取反；拖拽期间方向不变，起点缓存一次即可 */
  sign: number;
  frame: number | null;
  pending: number | null;
}

/**
 * 分隔条的一次拖拽生命周期。
 *
 * 单一职责：从 pointerdown 建立拖拽会话，pointermove 把位移换算成百分比、
 * 用 `requestAnimationFrame` 合并成每帧一次写入，pointerup 结算并提交布局。
 *
 * - pointer capture 保证指针移出元素后仍能继续拖拽；
 * - px → % 用 group 主轴尺寸换算（为 0 时按 1px 兜底），横向在 RTL 下取反；
 * - 与布局引擎的交互全部通过 `ctx` 注入，因此可以脱离引擎单独驱动。
 */
export function createHandleDrag(
  ctx: HandleDragContext,
  options: HandleDragOptions,
): HandleDragHandlers {
  let drag: DragState | undefined;

  const axisCoordinate = (event: PointerEvent) =>
    ctx.orientation() === "horizontal" ? event.clientX : event.clientY;

  /** 横向 RTL 时位移方向取反（纵向始终正向） */
  const dragSign = () => {
    if (ctx.orientation() !== "horizontal") return 1;
    return ctx.isRtl() ? -1 : 1;
  };

  const flush = () => {
    if (!drag) return;
    drag.frame = null;
    // frame 只在 pointermove 写入 pending 后调度，回调执行时 pending 必有值。
    ctx.setAdjacentSize(drag.handle, drag.pending!);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (options.disabled() || event.button !== 0) return;

    const handle = event.currentTarget as HTMLElement;
    const adjacent = ctx.resolveAdjacent(handle);
    if (!adjacent) return;

    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    drag = {
      pointerId: event.pointerId,
      handle,
      startCoordinate: axisCoordinate(event),
      startPrevSize: adjacent.prevSize,
      groupSizePx: ctx.groupSizePx() || 1,
      sign: dragSign(),
      frame: null,
      pending: null,
    };
    ctx.beginDrag();
    options.onDragging?.(true);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!drag || drag.pointerId !== event.pointerId) return;

    const handle = event.currentTarget as HTMLElement;
    if (!handle.hasPointerCapture(event.pointerId)) return;

    const deltaPx = (axisCoordinate(event) - drag.startCoordinate) * drag.sign;
    drag.pending = drag.startPrevSize + (deltaPx / drag.groupSizePx) * 100;

    // 每帧最多写一次 store，避免高频 pointermove 造成布局抖动
    if (drag.frame === null) {
      drag.frame = requestAnimationFrame(flush);
    }
  };

  /**
   * 结束一次拖拽会话。pointerup / pointercancel / lostpointercapture 都走
   * 同一套收尾：先落最后一帧、释放 capture、清全局 dragging 状态并提交布局。
   */
  const finish = (current: DragState, event?: PointerEvent) => {
    if (current.frame !== null) {
      cancelAnimationFrame(current.frame);
      current.frame = null;
      // 同上：有 frame 就一定有 pending。
      ctx.setAdjacentSize(current.handle, current.pending!);
    }
    if (event && current.handle.hasPointerCapture(event.pointerId)) {
      current.handle.releasePointerCapture(event.pointerId);
    }
    drag = undefined;
    ctx.endDrag();
    options.onDragging?.(false);
    ctx.commitLayout();
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    finish(drag, event);
  };

  const onPointerCancel = (event: PointerEvent) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    finish(drag, event);
  };

  const onLostPointerCapture = (event: PointerEvent) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    finish(drag, event);
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onLostPointerCapture,
    dispose() {
      // 卸载也可能发生在拖拽中：必须复位 dragging，否则全局 cursor 与
      // user-select 样式会永远残留。
      if (!drag) return;
      if (drag.frame != null) cancelAnimationFrame(drag.frame);
      drag = undefined;
      ctx.endDrag();
      options.onDragging?.(false);
    },
  };
}
