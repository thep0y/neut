import type { MessageScrollerScrollOptions } from "./message-scroller.types";

export interface PendingScrollOptions {
  getMessageElement: (id: string) => HTMLElement | undefined;
  scrollToElement: (
    element: HTMLElement,
    options?: MessageScrollerScrollOptions,
  ) => boolean;
  itemCount: () => number;
  setPendingScroll: (value: boolean) => void;
  markDefaultApplied: () => void;
  capturePrependAnchor: () => void;
}

export interface PendingScroll {
  /** 目标行尚未挂载时排队；已挂载但不存在返回 false */
  scrollToMessage: (
    id: string,
    options?: MessageScrollerScrollOptions,
  ) => boolean;
  /** 尝试消费排队目标；成功返回 true */
  flush: () => boolean;
  /** 目标行注册后合并到下一帧处理 */
  schedule: () => void;
  hasPending: () => boolean;
  pendingId: () => string | undefined;
  dispose: () => void;
}

/**
 * 排队补滚：客户端解析永久链接时，目标行可能还没挂载。
 *
 * 单独成模块是因为 pendingMessage/pendingFrame 的生命周期容易和内容变化、
 * resize、卸载清理缠在一起；这里只负责“排队 → 一帧后尝试 → 失败继续等”。
 */
export function createPendingScroll(
  options: PendingScrollOptions,
): PendingScroll {
  let pending: {
    id: string;
    options?: MessageScrollerScrollOptions;
  } | null = null;
  let frame: number | null = null;

  const flush = () => {
    if (!pending) return false;
    const element = options.getMessageElement(pending.id);
    if (!element || !options.scrollToElement(element, pending.options)) {
      return false;
    }
    pending = null;
    options.markDefaultApplied();
    options.setPendingScroll(false);
    return true;
  };

  const schedule = () => {
    if (frame !== null) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      if (flush()) options.capturePrependAnchor();
    });
  };

  const scrollToMessage = (
    id: string,
    command?: MessageScrollerScrollOptions,
  ) => {
    const element = options.getMessageElement(id);
    if (element) {
      if (options.scrollToElement(element, command)) {
        pending = null;
        return true;
      }
      pending = { id, options: command };
      return true;
    }
    // 会话尚未挂载任何行时可排队（客户端解析永久链接）；已挂载但缺失则返回 false
    if (options.itemCount() === 0) {
      pending = { id, options: command };
      options.setPendingScroll(false);
      return true;
    }
    return false;
  };

  return {
    scrollToMessage,
    flush,
    schedule,
    hasPending: () => pending !== null,
    pendingId: () => pending?.id,
    dispose() {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
    },
  };
}
