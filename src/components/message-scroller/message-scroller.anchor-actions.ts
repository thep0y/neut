import {
  firstAnchorFrom,
  firstUnhandledAnchor,
  hasMultipleAnchorsFrom,
} from "./message-scroller.anchors";
import type { MessageScrollerScrollOptions } from "./message-scroller.types";

export interface AnchorActionsOptions {
  autoScroll: () => boolean;
  isFollowing: () => boolean;
  scrollableStart: () => boolean;
  handled: WeakSet<HTMLElement>;
  scrollToElement: (
    element: HTMLElement,
    options?: MessageScrollerScrollOptions,
    config?: { keepPreviousPeek?: boolean },
  ) => boolean;
  scrollToEnd: (options?: MessageScrollerScrollOptions) => boolean;
  applyDefaultScroll: () => boolean;
  capturePrependAnchor: () => void;
  commitState: () => void;
  scheduleVisibility: () => void;
}

/**
 * 首次测量与新锚点行的落点决策。
 *
 * 与 anchoring 的排队/默认定位分开：这里只回答“列表从空变非空怎么落”、
 * “新增 scrollAnchor 行是否要跟随”，不持有滚动状态机。
 */
export function createAnchorActions(options: AnchorActionsOptions) {
  /** 首次测量（会话从空变非空）：标记既有锚点并按 defaultScrollPosition 定位 */
  const handleFirstMeasure = (list: HTMLElement[]): void => {
    // 初次定位时把已存在的锚点标记为已处理，避免后续 resize/属性变化误触发重锚定
    for (const element of list) {
      if (element.dataset.scrollAnchor === "true") {
        options.handled.add(element);
      }
    }
    if (options.applyDefaultScroll()) {
      options.capturePrependAnchor();
      return;
    }
    if (
      list.length > 0 &&
      options.autoScroll() &&
      options.scrollToEnd({ behavior: "auto" })
    ) {
      options.capturePrependAnchor();
      return;
    }
    options.commitState();
    options.scheduleVisibility();
    options.capturePrependAnchor();
  };

  /** 新锚点行：返回 true 表示已处理（调用方直接收尾） */
  const handleNewAnchorRows = (
    list: HTMLElement[],
    previousCount: number,
  ): boolean => {
    if (list.length > previousCount) {
      const firstNewAnchor = firstAnchorFrom(list, previousCount);
      if (!firstNewAnchor) return false;

      // 同批新增多个锚点：跟随底部，避免在多个锚点间跳来跳去
      if (
        options.autoScroll() &&
        options.isFollowing() &&
        hasMultipleAnchorsFrom(list, previousCount)
      ) {
        options.scrollToEnd({ behavior: "auto" });
      } else if (
        // autoScroll 关闭时锚点是显式行为；开启时只有仍在实时边缘、或
        // 用户根本没往上翻（scrollableStart=false）才跟随新锚点。用户翻历史
        // 时新回合不应把视口强行拉走。
        !options.autoScroll() ||
        options.isFollowing() ||
        !options.scrollableStart()
      ) {
        options.scrollToElement(
          firstNewAnchor,
          { align: "start" },
          { keepPreviousPeek: true },
        );
      }
      options.handled.add(firstNewAnchor);
      options.capturePrependAnchor();
      return true;
    }

    // 行数没变但出现了未处理的新锚点（例如给已有行打开 scrollAnchor）
    if (list.length === previousCount) {
      const unhandled = firstUnhandledAnchor(list, options.handled);
      if (unhandled) {
        options.scrollToElement(
          unhandled,
          { align: "start" },
          { keepPreviousPeek: true },
        );
        options.handled.add(unhandled);
        options.capturePrependAnchor();
        return true;
      }
    }
    return false;
  };

  return { handleFirstMeasure, handleNewAnchorRows };
}

export type AnchorActions = ReturnType<typeof createAnchorActions>;
