export interface ResizeActionsOptions {
  isFollowing: () => boolean;
  autoScroll: () => boolean;
  scrollToEnd: () => boolean;
  reanchorToAnchoredMessage: () => boolean;
  spacerHeight: () => number;
  scheduleState: () => void;
  scheduleVisibility: () => void;
  commitState: () => void;
  capturePrependAnchor: () => void;
  invalidateMeasure: () => void;
}

/**
 * resize / 滚动后的收尾动作。
 *
 * resize 只有在“跟随底部”或“需要原地重锚定”时才主动滚动；否则只提交状态，
 * 避免尺寸变化把用户正在阅读的位置拉走。
 */
export function createResizeActions(options: ResizeActionsOptions) {
  const handleResize = () => {
    options.invalidateMeasure();
    if (options.isFollowing() && options.autoScroll()) {
      options.scrollToEnd();
      return;
    }
    const before = options.spacerHeight();
    if (options.reanchorToAnchoredMessage()) {
      if (options.autoScroll() && before > 0 && options.spacerHeight() === 0) {
        options.scrollToEnd();
      }
      return;
    }
    options.scheduleState();
    options.scheduleVisibility();
  };

  const syncAfterScroll = () => {
    options.commitState();
    options.scheduleVisibility();
    options.capturePrependAnchor();
  };

  return { handleResize, syncAfterScroll };
}
