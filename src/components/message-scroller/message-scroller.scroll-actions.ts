import type { ScrollCommands } from "./message-scroller.commands";
import type { PrependAnchor } from "./message-scroller.prepend-anchor";
import type { ScrollState } from "./message-scroller.scroll-state";
import type { MessageScrollerScrollOptions } from "./message-scroller.types";

export interface ScrollActionsOptions {
  commands: ScrollCommands;
  prepend: PrependAnchor;
  state: ScrollState;
}

export interface ScrollActions {
  scrollToStart: (options?: MessageScrollerScrollOptions) => boolean;
  scrollToEnd: (options?: MessageScrollerScrollOptions) => boolean;
  scrollToElement: (
    element: HTMLElement,
    options?: MessageScrollerScrollOptions,
    config?: { keepPreviousPeek?: boolean },
  ) => boolean;
  reanchorToAnchoredMessage: () => boolean;
}

/**
 * 命令包装：命令负责真正的滚动与 spacer，这里负责锚定状态
 * （prependAnchor 的目标行、streamingTurn 的原地重锚定目标）。
 */
export function createScrollActions(
  options: ScrollActionsOptions,
): ScrollActions {
  let streamingTurn: HTMLElement | null = null;

  const scrollToStart = (command?: MessageScrollerScrollOptions) => {
    streamingTurn = null;
    return options.commands.scrollToStart(command);
  };

  const scrollToEnd = (command?: MessageScrollerScrollOptions) => {
    streamingTurn = null;
    return options.commands.scrollToEnd(command);
  };

  const scrollToElement = (
    element: HTMLElement,
    command?: MessageScrollerScrollOptions,
    { keepPreviousPeek = false }: { keepPreviousPeek?: boolean } = {},
  ) => {
    const ok = options.commands.scrollToElement(element, command, {
      keepPreviousPeek,
    });
    if (!ok) return false;

    options.prepend.setFromElement(element);
    streamingTurn = keepPreviousPeek ? element : null;
    return true;
  };

  const reanchorToAnchoredMessage = () => {
    const element = streamingTurn;
    if (!element?.isConnected || !options.state.isAnchored()) return false;
    return scrollToElement(
      element,
      { align: "start" },
      { keepPreviousPeek: true },
    );
  };

  return {
    scrollToStart,
    scrollToEnd,
    scrollToElement,
    reanchorToAnchoredMessage,
  };
}
