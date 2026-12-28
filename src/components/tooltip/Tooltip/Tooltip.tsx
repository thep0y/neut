import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  untrack,
} from "solid-js";
import { useEscapeLayer, useHoverIntent } from "~/hooks";
import { TooltipContext } from "./Tooltip.context";
import { useTooltipProviderContext } from "../TooltipProvider/TooltipProvider.context";
import { useTooltipGroupContext } from "../TooltipGroup/TooltipGroup.context";
import { createChangeEventDetails } from "~/utils";
import type {
  TooltipChangeEventReason,
  TooltipContextValue,
  TooltipProps,
} from "./Tooltip.types";
import type { Rect } from "~/lib";
import type { JSX } from "@solidjs/web";

const DEFAULT_OPEN_DELAY = 700;
const DEFAULT_CLOSE_DELAY = 150;

/**
 * Tooltip 根组件：不渲染任何 DOM，只负责状态管理 + 提供 context。
 * 真正的展示交给 <TooltipTrigger>/<TooltipContent>/<TooltipArrow>。
 *
 * 如果外面包了 <TooltipGroup>，组内相邻 trigger 之间切换 hover 会跳过
 * openDelay，并触发"从旧位置滑到新位置"的过渡（细节见 TooltipGroup.context.ts）。
 *
 * @example
 * ```tsx
 * <Tooltip openDelay={300}>
 *   <TooltipTrigger>悬停我</TooltipTrigger>
 *   <TooltipContent>
 *     提示内容
 *     <TooltipArrow />
 *   </TooltipContent>
 * </Tooltip>
 * ```
 */
export function Tooltip(props: TooltipProps): JSX.Element {
  const group = useTooltipGroupContext(); // undefined 是正常情况，代表没用 TooltipGroup
  const provider = useTooltipProviderContext();

  // defaultOpen 是初始种子：untrack 声明只读一次的一次性快照，父组件后续改
  // default 不应覆盖用户已经打开/关闭过的本地状态。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  const open = createMemo(() =>
    props.open !== undefined ? props.open : internalOpen(),
  );
  const disabled = createMemo(() => !!props.disabled);

  const [reference, setReference] = createSignal<Element>();
  // TooltipContent 在 owner cleanup 里会把它清回 undefined（避免上层读到已
  // detached 节点的 0 矩形），属于刻意在受控作用域内的写入。
  const [floating, setFloating] = createSignal<HTMLElement | undefined>(
    undefined,
    { ownedWrite: true },
  );
  const [pendingSlideFrom, setPendingSlideFrom] = createSignal<Rect>();
  const [suppressExitAnimation, setSuppressExitAnimation] = createSignal(false);

  const commit = (
    next: boolean,
    reason: TooltipChangeEventReason = "none",
    event?: Event,
  ) => {
    // 已处于目标状态时不再回调：requestClose 可能在从未打开时被调用，
    // openImmediate 也可能在已打开时重复触发。
    if (next === open()) return;
    const details = createChangeEventDetails(reason, event);
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (props.open === undefined) setInternalOpen(next);
  };

  const intent = useHoverIntent<TooltipChangeEventReason>({
    open,
    disabled,
    commit,
    openDelay: () => props.openDelay ?? provider?.delay() ?? DEFAULT_OPEN_DELAY,
    closeDelay: () =>
      props.closeDelay ?? provider?.closeDelay() ?? DEFAULT_CLOSE_DELAY,
    onBeforeOpen: (_reason, event) => {
      // 组内抢占：如果当前组里已经有一个活跃的 tooltip（哪怕它还在自己的
      // closeDelay 倒计时里），claim() 会立即强制关闭它、把它此刻的矩形要回来。
      const claimedRect = group?.claim();
      if (!claimedRect) return false;
      setPendingSlideFrom(claimedRect);
      commit(true, "group-claim", event);
      return true;
    },
  });

  const requestOpen = (
    reason: TooltipChangeEventReason = "none",
    event?: Event,
  ) => intent.requestOpen(reason, event);

  const requestClose = (
    reason: TooltipChangeEventReason = "none",
    event?: Event,
  ) => intent.requestClose(reason, event);

  const openImmediate = (
    reason: TooltipChangeEventReason = "none",
    event?: Event,
  ) => {
    if (!disabled() && !open()) {
      const claimedRect = group?.claim();
      if (claimedRect) {
        setPendingSlideFrom(claimedRect);
        intent.clearTimers();
        commit(true, "group-claim", event);
        return;
      }
    }
    intent.openImmediate(reason, event);
  };

  const closeImmediate = (
    reason: TooltipChangeEventReason = "none",
    event?: Event,
  ) => intent.closeImmediate(reason, event);

  // hover 打开时焦点通常不在 trigger 上，trigger 的 keydown 收不到 Escape；
  // 用共享 Escape 层兜底，同时保证栈顶只关当前浮层。
  useEscapeLayer({
    enabled: open,
    onEscape: (event) => closeImmediate("escape-key", event),
  });

  /**
   * 专门给 <TooltipGroup> 抢占用的关闭方式：和 closeImmediate 的区别是，
   * 这里会额外标记 suppressExitAnimation，告诉 TooltipContent 的 Presence
   * 逻辑跳过退场动画、立即卸载。
   */
  const forceCloseForGroup = () => {
    setSuppressExitAnimation(true);
    intent.clearTimers();
    commit(false, "group-claim");
  };

  const keepOpen = intent.keepOpen;

  // 打开期间把自己登记成"组内当前活跃的 tooltip"，供其他 trigger 打开时
  // claim 走（触发平移过渡）。关闭或卸载时由 effect cleanup 自动取消登记。
  createEffect(
    () => (group && open() ? group : undefined),
    (activeGroup) =>
      activeGroup?.registerActive({
        rect: () => floating()?.getBoundingClientRect(),
        forceClose: forceCloseForGroup,
      }),
  );

  const contentId = `tooltip-${createUniqueId()}`;

  const ctx: TooltipContextValue = {
    open,
    disabled,
    contentId,
    reference,
    setReference,
    floating,
    setFloating,
    requestOpen,
    requestClose,
    openImmediate,
    closeImmediate,
    keepOpen,
    pendingSlideFrom,
    clearPendingSlideFrom: () => setPendingSlideFrom(undefined),
    suppressExitAnimation,
    clearSuppressExitAnimation: () => setSuppressExitAnimation(false),
  };

  return <TooltipContext value={ctx}>{props.children}</TooltipContext>;
}
