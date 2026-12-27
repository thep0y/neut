import { createSignal, untrack, type Accessor } from "solid-js";
import type { DomMeasure } from "./message-scroller.dom-measure";
import type { ScrollCommands } from "./message-scroller.commands";
import type { ScrollState } from "./message-scroller.scroll-state";
import type {
  MessageScrollerProviderProps,
  MessageScrollerScrollOptions,
} from "./message-scroller.types";
import { createAnchorActions } from "./message-scroller.anchor-actions";
import { createContentChange } from "./message-scroller.content-change";
import { createDefaultScroll } from "./message-scroller.default-scroll";
import { createInitialVisibility } from "./message-scroller.initial-visibility";
import { createPendingScroll } from "./message-scroller.pending-scroll";
import { createPrependAnchor } from "./message-scroller.prepend-anchor";
import { createResizeActions } from "./message-scroller.resize-actions";
import { createScrollActions } from "./message-scroller.scroll-actions";

type EngineOptions = Required<Omit<MessageScrollerProviderProps, "children">>;

/**
 * 锚定与保位。
 *
 * 单一职责：决定"内容变了之后该滚到哪里"——初次定位、prepend 保位、
 * 新回合锚定、回复生长的原地重锚定、以及 `scrollToMessage` 的排队补滚。
 * 它只调用 `ScrollCommands` 的命令，自己不写 `scrollTop`、不读 IO。
 *
 * 之所以独立成块：这 200 行里全是**判断**（行数变没变、首个可见行是否被挤下去、
 * 新锚点是一个还是一批、锚点是否已处理过），而几何与模式迁移都在别的模块里，
 * 拆开后这些判断可以单独表述。
 */
interface AnchoringOptions {
  viewport: Accessor<HTMLElement | undefined>;
  content: Accessor<HTMLElement | undefined>;
  options: () => EngineOptions;
  measure: DomMeasure;
  commands: ScrollCommands;
  state: ScrollState;
  /** 分帧提交滚动状态（`scroll-state.schedule`） */
  scheduleState: () => void;
  /** 立即提交滚动状态（`scroll-state.commit`） */
  commitState: () => void;
  /** 同步一次可见性 */
  scheduleVisibility: () => void;
  /** Viewport 的 prop：上方插入历史时是否保持可见行 */
  preserveScrollOnPrepend: Accessor<boolean>;
  /** 查询某个 id 是否已挂载（行注册表由引擎持有） */
  getMessageElement: (id: string) => HTMLElement | undefined;
}

export interface Anchoring {
  /** 是否要在应用定位前用 `data-pending-scroll` 遮住视口 */
  pendingScroll: Accessor<boolean>;
  scrollToStart: (command?: MessageScrollerScrollOptions) => boolean;
  scrollToEnd: (command?: MessageScrollerScrollOptions) => boolean;
  scrollToElement: (
    element: HTMLElement,
    command?: MessageScrollerScrollOptions,
    options?: { keepPreviousPeek?: boolean },
  ) => boolean;
  scrollToMessage: (
    messageId: string,
    command?: MessageScrollerScrollOptions,
  ) => boolean;
  /** 回复生长时把锚定行原地固定回阅读线 */
  reanchorToAnchoredMessage: () => boolean;
  /** 内容子元素变化（MutationObserver / 初次挂载） */
  handleContentChange: () => void;
  /** 尺寸变化（ResizeObserver） */
  handleResize: () => void;
  /** 滚动之后：提交状态 + 同步可见性 + 重记 prepend 锚点 */
  syncAfterScroll: () => void;
  /** 记忆首个可见行（prepend 保位用） */
  capturePrependAnchor: () => void;
  /** 某一行注册进来时调用：若正在等它，排一次补滚 */
  notifyMessageRegistered: (id: string) => void;
  dispose: () => void;
}

/**
 * 装配函数：这里只把 prepend/pending/default/anchor/content/resize 等模块
 * 按依赖顺序接线，并持有它们共享的会话状态。所有会分支的判断都已拆到
 * 独立模块，因此不再按 20 行规则继续切分——再拆只会把同一组参数搬来搬去。
 */
export function createAnchoring(options: AnchoringOptions): Anchoring {
  // 初始遮罩由 defaultScrollPosition 的 writable derived signal 派生，
  // 之后一律由命令式流程收敛。
  // 只读一次作为初始遮罩；之后的 provider 配置变化不能把已清除的遮罩重新打开。
  const [pendingScroll, setPendingScroll] = createSignal(
    untrack(() => options.options().defaultScrollPosition !== "start"),
  );

  const handledScrollAnchors = new WeakSet<HTMLElement>();
  let itemCount = 0;
  let firstItem: HTMLElement | null = null;
  let defaultApplied = false;
  /** 当前"锚定/正在生长"的那一行（原地重锚定的目标） */

  const initialVisibility = createInitialVisibility({
    viewport: options.viewport,
    onVisible: () => handleContentChange(),
  });

  const prepend = createPrependAnchor({
    viewport: options.viewport,
    items: options.measure.items,
    itemTopInViewport: options.measure.itemTopInViewport,
    scheduleState: options.scheduleState,
    scheduleVisibility: options.scheduleVisibility,
  });
  const capturePrependAnchor = prepend.capture;
  const restorePrependAnchor = prepend.restore;

  const {
    scrollToStart,
    scrollToEnd,
    scrollToElement,
    reanchorToAnchoredMessage,
  } = createScrollActions({
    commands: options.commands,
    prepend,
    state: options.state,
  });

  const pending = createPendingScroll({
    getMessageElement: options.getMessageElement,
    scrollToElement,
    itemCount: () => itemCount,
    setPendingScroll,
    markDefaultApplied: () => {
      defaultApplied = true;
    },
    capturePrependAnchor,
  });

  const defaultScroll = createDefaultScroll({
    viewport: options.viewport,
    itemCount: () => itemCount,
    isApplied: () => defaultApplied,
    markApplied: () => {
      defaultApplied = true;
    },
    setPendingScroll,
    items: options.measure.items,
    contentBottom: options.measure.contentBottom,
    itemOffsetTop: options.measure.itemOffsetTop,
    defaultPosition: () => options.options().defaultScrollPosition,
    scrollToStart,
    scrollToEnd,
    scrollToElement,
  });

  const anchorActions = createAnchorActions({
    autoScroll: () => options.options().autoScroll,
    isFollowing: options.state.isFollowing,
    scrollableStart: options.state.scrollableStart,
    handled: handledScrollAnchors,
    scrollToElement,
    scrollToEnd,
    applyDefaultScroll: defaultScroll.apply,
    capturePrependAnchor,
    commitState: options.commitState,
    scheduleVisibility: options.scheduleVisibility,
  });

  const contentChange = createContentChange({
    content: options.content,
    items: options.measure.items,
    getItemCount: () => itemCount,
    setItemCount: (count) => {
      itemCount = count;
    },
    getFirstItem: () => firstItem,
    setFirstItem: (element) => {
      firstItem = element;
    },
    isDefaultApplied: () => defaultApplied,
    pending,
    initialVisibility,
    preserveScrollOnPrepend: options.preserveScrollOnPrepend,
    restorePrependAnchor,
    capturePrependAnchor,
    anchorActions,
    autoScroll: () => options.options().autoScroll,
    isFollowing: options.state.isFollowing,
    scrollToEnd,
    commitState: options.commitState,
    scheduleVisibility: options.scheduleVisibility,
    setPendingScroll,
  });
  const handleContentChange = contentChange.handleContentChange;

  const resizeActions = createResizeActions({
    isFollowing: options.state.isFollowing,
    autoScroll: () => options.options().autoScroll,
    scrollToEnd: () => scrollToEnd(),
    reanchorToAnchoredMessage,
    spacerHeight: options.commands.spacerHeight,
    scheduleState: options.scheduleState,
    scheduleVisibility: options.scheduleVisibility,
    commitState: options.commitState,
    capturePrependAnchor,
    invalidateMeasure: options.measure.invalidate,
  });
  const handleResize = resizeActions.handleResize;
  const syncAfterScroll = resizeActions.syncAfterScroll;

  return {
    pendingScroll,
    scrollToStart,
    scrollToEnd,
    scrollToElement,
    scrollToMessage: pending.scrollToMessage,
    reanchorToAnchoredMessage,
    handleContentChange,
    handleResize,
    syncAfterScroll,
    capturePrependAnchor,
    notifyMessageRegistered(id) {
      if (pending.pendingId() === id) pending.schedule();
    },
    dispose() {
      initialVisibility.dispose();
      pending.dispose();
    },
  };
}
