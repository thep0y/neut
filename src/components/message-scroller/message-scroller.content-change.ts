import type { AnchorActions } from "./message-scroller.anchor-actions";
import type { InitialVisibility } from "./message-scroller.initial-visibility";
import type { PendingScroll } from "./message-scroller.pending-scroll";

export interface ContentChangeOptions {
  content: () => HTMLElement | undefined;
  items: () => HTMLElement[];
  getItemCount: () => number;
  setItemCount: (count: number) => void;
  getFirstItem: () => HTMLElement | null;
  setFirstItem: (element: HTMLElement | null) => void;
  isDefaultApplied: () => boolean;
  pending: PendingScroll;
  initialVisibility: InitialVisibility;
  preserveScrollOnPrepend: () => boolean;
  restorePrependAnchor: () => void;
  capturePrependAnchor: () => void;
  anchorActions: AnchorActions;
  autoScroll: () => boolean;
  isFollowing: () => boolean;
  scrollToEnd: () => boolean;
  commitState: () => void;
  scheduleVisibility: () => void;
  setPendingScroll: (value: boolean) => void;
}

/**
 * 内容变化编排：初次定位 / prepend 保位 / 新回合锚定 / 跟随 / 尺寸。
 *
 * 只做顺序决策，具体落点交给 defaultScroll / anchorActions / prepend。
 */
export function createContentChange(options: ContentChangeOptions) {
  const handleContentChange = () => {
    const content = options.content();
    if (!content) return;

    const list = options.items();
    const previousCount = options.getItemCount();
    const previousFirst = options.getFirstItem();

    // 空会话不隐藏视口（data-pending-scroll 跳过）
    if (list.length === 0) options.setPendingScroll(false);

    if (
      options.getItemCount() === 0 &&
      list.length > 0 &&
      !options.isDefaultApplied() &&
      !options.pending.hasPending()
    ) {
      if (options.initialVisibility.deferIfOffscreen()) return;
    }

    options.setItemCount(list.length);
    options.setFirstItem(list[0] ?? null);

    if (options.pending.flush()) {
      options.capturePrependAnchor();
      return;
    }

    if (previousCount === 0) {
      options.anchorActions.handleFirstMeasure(list);
      return;
    }

    // 走到这里说明 previousCount > 0：上一次测量时列表非空，而那次已经把
    // firstItem 设成了当时的首项，因此 previousFirst 必然非空，无需再兜底。
    const previousFirstIndex = list.indexOf(previousFirst as HTMLElement);
    if (options.preserveScrollOnPrepend() && previousFirstIndex > 0) {
      options.restorePrependAnchor();
      options.capturePrependAnchor();
      return;
    }

    if (options.anchorActions.handleNewAnchorRows(list, previousCount)) return;

    if (options.isFollowing() && options.autoScroll()) {
      options.scrollToEnd();
    } else {
      options.commitState();
      options.scheduleVisibility();
    }
    options.capturePrependAnchor();
  };

  return { handleContentChange };
}
