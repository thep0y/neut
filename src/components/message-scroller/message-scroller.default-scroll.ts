import type { MessageScrollerScrollOptions } from "./message-scroller.types";

export interface DefaultScrollOptions {
  viewport: () => HTMLElement | undefined;
  itemCount: () => number;
  isApplied: () => boolean;
  markApplied: () => void;
  setPendingScroll: (value: boolean) => void;
  items: () => HTMLElement[];
  contentBottom: () => number;
  itemOffsetTop: (element: HTMLElement) => number;
  defaultPosition: () => "start" | "end" | "last-anchor";
  scrollToStart: (options?: MessageScrollerScrollOptions) => boolean;
  scrollToEnd: (options?: MessageScrollerScrollOptions) => boolean;
  scrollToElement: (
    element: HTMLElement,
    options?: MessageScrollerScrollOptions,
    config?: { keepPreviousPeek?: boolean },
  ) => boolean;
}

/**
 * 首次非空渲染时按 defaultScrollPosition 定位一次。
 *
 * 独立成模块是因为 last-anchor 需要同时读 items/contentBottom/itemOffsetTop，
 * 并决定“直接到底”还是“把最后锚点顶到顶部”；和内容变化主流程分开更好推理。
 */
export function createDefaultScroll(options: DefaultScrollOptions) {
  const apply = () => {
    const viewport = options.viewport();
    if (!viewport || options.isApplied() || options.itemCount() === 0) {
      return false;
    }

    const position = options.defaultPosition();
    let applied = false;
    if (position === "last-anchor") {
      const list = options.items();
      const lastAnchor =
        [...list].reverse().find((el) => el.dataset.scrollAnchor === "true") ??
        null;
      if (!lastAnchor) {
        applied = options.scrollToEnd({ behavior: "auto" });
      } else if (
        options.contentBottom() - options.itemOffsetTop(lastAnchor) <=
        viewport.clientHeight
      ) {
        // 该回合完全放得下 → 直接到底
        applied = options.scrollToEnd({ behavior: "auto" });
      } else {
        applied = options.scrollToElement(
          lastAnchor,
          { align: "start" },
          { keepPreviousPeek: true },
        );
      }
    } else if (position === "end") {
      applied = options.scrollToEnd({ behavior: "auto" });
    } else {
      applied = options.scrollToStart({ behavior: "auto" });
    }

    if (applied) {
      options.markApplied();
      options.setPendingScroll(false);
    }
    return applied;
  };

  return { apply };
}
