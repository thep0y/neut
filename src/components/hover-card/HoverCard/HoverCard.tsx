import { createMemo, createSignal, createUniqueId, untrack } from "solid-js";
import { useEscapeLayer, useHoverIntent } from "~/hooks";
import { HoverCardContext } from "../hover-card.context";
import { createChangeEventDetails } from "~/utils";
import type {
  HoverCardChangeEventReason,
  HoverCardContextValue,
  HoverCardProps,
} from "../hover-card.types";
import type { JSX } from "@solidjs/web";

const DEFAULT_DELAY = 700;
const DEFAULT_CLOSE_DELAY = 300;

/**
 * HoverCard 根:只管理开关状态与延迟计时,不渲染 DOM。
 * 打开延迟默认 700ms、关闭延迟 300ms;trigger 上的 delay/closeDelay 优先。
 */
export function HoverCard(props: HoverCardProps): JSX.Element {
  // defaultOpen 是初始种子：untrack 声明只读一次的一次性快照，
  // 父级后续改 default 不覆盖本地开关状态。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  const open = createMemo(() =>
    props.open !== undefined ? props.open : internalOpen(),
  );
  const disabled = createMemo(() => !!props.disabled);

  const [reference, setReference] = createSignal<Element>();
  const [floating, setFloating] = createSignal<HTMLElement>();

  const commit = (
    next: boolean,
    reason: HoverCardChangeEventReason = "none",
    event?: Event,
  ) => {
    // 已处于目标状态时不再回调：openImmediate 可能重复触发，
    // closeImmediate 也可能在从未打开时被调用。
    if (next === open()) return;
    const details = createChangeEventDetails(reason, event);
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (props.open === undefined) setInternalOpen(next);
  };

  const intent = useHoverIntent<HoverCardChangeEventReason>({
    open,
    disabled,
    commit,
    openDelay: () => props.delay ?? DEFAULT_DELAY,
    closeDelay: () => props.closeDelay ?? DEFAULT_CLOSE_DELAY,
  });

  const requestOpen = (
    delayOverride?: number,
    reason: HoverCardChangeEventReason = "hover",
    event?: Event,
  ) => intent.requestOpen(reason, event, delayOverride);

  const requestClose = (
    closeDelayOverride?: number,
    reason: HoverCardChangeEventReason = "hover",
    event?: Event,
  ) => intent.requestClose(reason, event, closeDelayOverride);

  const openImmediate = (
    reason: HoverCardChangeEventReason = "none",
    event?: Event,
  ) => intent.openImmediate(reason, event);

  const closeImmediate = (
    reason: HoverCardChangeEventReason = "none",
    event?: Event,
  ) => intent.closeImmediate(reason, event);

  const keepOpen = intent.keepOpen;

  // 悬停打开的卡片焦点通常不在 trigger 上，trigger 的 keydown 收不到 Escape；
  // 与 Tooltip 一样用共享 Escape 层兜底，同时允许焦点在卡片内容内时关闭。
  useEscapeLayer({
    enabled: open,
    onEscape: (event) => closeImmediate("escape-key", event),
  });

  const ctx: HoverCardContextValue = {
    open,
    disabled,
    contentId: `hover-card-${createUniqueId()}`,
    reference,
    setReference,
    floating,
    setFloating,
    requestOpen,
    requestClose,
    openImmediate,
    closeImmediate,
    keepOpen,
  };

  return <HoverCardContext value={ctx}>{props.children}</HoverCardContext>;
}
