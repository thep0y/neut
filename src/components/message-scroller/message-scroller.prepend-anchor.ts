import { AT_EDGE_TOLERANCE } from "./message-scroller.utils";

export interface PrependAnchorOptions {
  viewport: () => HTMLElement | undefined;
  items: () => HTMLElement[];
  itemTopInViewport: (element: HTMLElement) => number;
  scheduleState: () => void;
  scheduleVisibility: () => void;
}

export interface PrependAnchor {
  /** 记忆首个可见行及其相对视口的位置 */
  capture: () => void;
  /** 按首个可见行的位移补偿 scrollTop；无锚点/已断开时返回 false */
  restore: () => boolean;
  /** scrollToElement 成功后把目标行直接设为锚点 */
  setFromElement: (element: HTMLElement) => void;
}

/**
 * prepend 保位：记录当前首个可见行，DOM 插入后用它的视口位移补偿 scrollTop。
 *
 * 独立成模块是因为 capture 的热路径包含"从上一次锚点附近继续扫描"的 hint
 * 逻辑，和 anchoring 的其它命令/生命周期无关。
 */
export function createPrependAnchor(
  options: PrependAnchorOptions,
): PrependAnchor {
  let anchor: {
    element: HTMLElement;
    viewportTop: number;
    index: number;
  } | null = null;

  const capture = () => {
    const viewport = options.viewport();
    if (!viewport) {
      anchor = null;
      return;
    }
    const viewportRect = viewport.getBoundingClientRect();
    const top = viewportRect.top;
    const bottom = viewportRect.bottom;
    const list = options.items();
    const isVisible = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      return rect.bottom > top && rect.top < bottom;
    };

    // 滚动热路径：从上一次的锚点附近继续找，而不是每帧从第 0 行重扫。
    // 先宣布结果变量，任何无法用 hint 的情况都回退到全量扫描。
    let firstIndex = -1;
    const hint = anchor;
    const hintIndex =
      hint && list[hint.index] === hint.element ? hint.index : -1;

    if (hintIndex !== -1) {
      const prevRect = hint!.element.getBoundingClientRect();
      const prevAbove = prevRect.bottom <= top;
      const prevBelow = prevRect.top >= bottom;

      if (prevAbove) {
        for (let index = hintIndex + 1; index < list.length; index++) {
          if (isVisible(list[index]!)) {
            firstIndex = index;
            break;
          }
        }
      } else if (prevBelow) {
        // 往回滚：从 hint 向前找第一个可见行（留下最早的那一行）
        for (let index = hintIndex - 1; index >= 0; index--) {
          if (isVisible(list[index]!)) firstIndex = index;
          else if (firstIndex !== -1) break;
        }
      } else {
        // hint 仍可见：向前找到连续可见区间的起点
        firstIndex = hintIndex;
        for (let index = hintIndex - 1; index >= 0; index--) {
          if (isVisible(list[index]!)) firstIndex = index;
          else break;
        }
      }
    }

    if (firstIndex === -1) {
      for (let index = 0; index < list.length; index++) {
        if (isVisible(list[index]!)) {
          firstIndex = index;
          break;
        }
      }
    }

    if (firstIndex === -1) {
      anchor = null;
      return;
    }
    const element = list[firstIndex]!;
    const rect = element.getBoundingClientRect();
    anchor = {
      element,
      viewportTop: rect.top - top,
      index: firstIndex,
    };
  };

  const restore = () => {
    const current = anchor;
    const viewport = options.viewport();
    if (!current || !viewport || !current.element.isConnected) return false;

    // 按"首个可见行相对视口的位移"补偿，而不是猜测高度差。
    // 元素与 viewport 的 rect 只读一次：滚动 delta 之后 anchor 的新位置
    // 正好是旧位置减去 delta，没必要再读一次布局。
    const currentTop = options.itemTopInViewport(current.element);
    const delta = currentTop - current.viewportTop;
    if (Math.abs(delta) <= AT_EDGE_TOLERANCE) return false;

    viewport.scrollTop += delta;
    current.viewportTop = currentTop - delta;
    options.scheduleState();
    options.scheduleVisibility();
    return true;
  };

  const setFromElement = (element: HTMLElement) => {
    anchor = {
      element,
      viewportTop: options.itemTopInViewport(element),
      index: options.items().indexOf(element),
    };
  };

  return { capture, restore, setFromElement };
}
