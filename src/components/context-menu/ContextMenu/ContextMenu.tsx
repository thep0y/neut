import { createEffect, createSignal, createUniqueId, untrack } from "solid-js";
import { createVirtualElement, type VirtualElement } from "~/lib";
import { useEscapeLayer, useScrollLock } from "~/hooks";
import { ContextMenuContext } from "./ContextMenu.context";
import type { ContextMenuProps } from "./ContextMenu.types";
import type {
  ContextMenuChangeEventReason,
  ContextMenuContextValue,
} from "../context-menu.types";
import { createChangeEventDetails } from "../context-menu.utils";
import type { JSX } from "@solidjs/web";

/** 菜单自身(根菜单/子菜单)的 popup 容器,允许在锁滚动期间继续在菜单内部滚动 */
const MENU_POPUP_SELECTOR =
  '[data-slot="context-menu-content"],[data-slot="context-menu-sub-content"]';

/**
 * ContextMenu 根组件:不渲染任何 DOM,只负责状态管理 + 提供 context。
 *
 * 这是 shadcn 基于 Base UI 的 ContextMenu 的 SolidJS 移植:Base UI 的 Root
 * 同样不渲染自己的 HTML 元素,只作为状态容器。
 *
 * 与普通菜单不同的地方在于"锚点":右键菜单的定位参照是鼠标点击的像素坐标,
 * 因此这里用 `createVirtualElement` 生成一个宽高为 0 的虚拟参照元素,
 * 再交给内容层用 position:fixed 定位(细节见 ContextMenuContent)。
 *
 * @example
 * ```tsx
 * <ContextMenu>
 *   <ContextMenuTrigger>右键点击这里</ContextMenuTrigger>
 *   <ContextMenuContent>
 *     <ContextMenuItem>个人资料</ContextMenuItem>
 *   </ContextMenuContent>
 * </ContextMenu>
 * ```
 */
export function ContextMenu(props: ContextMenuProps): JSX.Element {
  // 初始快照只取一次：body 顶层读取不会被追踪，用 untrack 明确表达意图。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  );
  const open = () => (props.open !== undefined ? props.open : internalOpen());
  const disabled = () => !!props.disabled;
  const loopFocus = () => props.loopFocus ?? true;
  const orientation = () => props.orientation ?? "vertical";
  const highlightItemOnHover = () => props.highlightItemOnHover ?? true;
  const modal = () => props.modal ?? true;

  const [finalFocus, setFinalFocus] = createSignal(true);
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const [anchor, setAnchor] = createSignal<VirtualElement>();
  const contentId = `context-menu-content-${createUniqueId()}`;
  const triggerId = `context-menu-trigger-${createUniqueId()}`;

  // defaultOpen / 受控 open 没有鼠标坐标时，退回到触发器中心作为锚点；
  // 连触发器都没有才真正不渲染菜单。
  createEffect(
    () => ({ open: open(), anchor: anchor(), trigger: trigger() }),
    ({ open: isOpen, anchor: currentAnchor, trigger: el }) => {
      if (!isOpen || currentAnchor !== undefined) return;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setAnchor(
        createVirtualElement({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          contextElement: el,
        }),
      );
    },
  );

  // 打开期间锁定页面滚动(Base UI menu 的 modal 默认行为),关闭时恢复。
  // 菜单自身(含子菜单)允许继续滚动。没有锚点时菜单无法定位，也不应该锁滚动。
  useScrollLock(() => open() && modal() && anchor() !== undefined, {
    allowedSelector: MENU_POPUP_SELECTOR,
  });

  // 已挂载的浮层容器(根菜单 + 各级子菜单),用于判断指针是否落在菜单内部。
  // 这里刻意不用响应式结构:它只在事件回调里读取,变化本身不需要驱动渲染。
  const menuElements = new Set<HTMLElement>();

  const restoreFocus = () => {
    const el = trigger();
    if (el && typeof el.focus === "function") {
      el.focus({ preventScroll: true });
    }
  };

  const commit = (
    next: boolean,
    reason: ContextMenuChangeEventReason,
    event?: Event,
  ): boolean => {
    const details = createChangeEventDetails(reason, event, trigger());
    // 先回调再落状态：调用方可以在 details.cancel() 里否决本次变更
    // （与 ToggleGroup / TimePicker / Drawer 一致，对齐 Base UI 的语义）
    props.onOpenChange?.(next, details);
    if (details.isCanceled) return false;
    if (props.open === undefined) {
      setInternalOpen(next);
    }
    return true;
  };

  const openAt = (
    x: number,
    y: number,
    contextElement: Element | undefined,
    event?: Event,
    reason: ContextMenuChangeEventReason = "trigger-press",
  ) => {
    if (disabled()) return;
    // 每次打开都换一个新的虚拟元素:即使菜单已经打开,右键到新位置也会
    // 触发 positioner 重新计算(autoUpdate 之外的一条路径)。
    setAnchor(createVirtualElement({ x, y, contextElement }));
    if (!open()) commit(true, reason, event);
  };

  // 受控 open 由外部置 false 时 closeAll 不会执行；若焦点已掉到 body，
  // 仍要把焦点还给触发器，避免键盘用户失去落点。
  let previousOpen: boolean | undefined;
  // closeAll 已经按 reason 处理过焦点（outside-press 还刻意不抢焦）；
  // 这里只兜底"受控 open 被外部置 false"这一条路径。
  let closedInternally = false;
  createEffect(
    () => ({ open: open(), finalFocus: finalFocus(), trigger: trigger() }),
    ({ open: isOpen, finalFocus: shouldFocus, trigger: triggerEl }) => {
      const wasOpen = previousOpen;
      previousOpen = isOpen;
      if (!wasOpen || isOpen) return;
      if (closedInternally) {
        closedInternally = false;
        return;
      }
      if (!shouldFocus) return;
      const active = document.activeElement;
      const insideClosingContent =
        active instanceof Element &&
        active.closest('[data-slot$="-content"]') !== null;
      // 外部点击时焦点已落在用户点中的目标上，不能抢；关闭中的菜单内容
      // 不算"用户目标"，它马上会被卸载，仍应把焦点还给触发器。
      if (active !== document.body && !insideClosingContent) return;
      const el = triggerEl?.isConnected ? triggerEl : undefined;
      el?.focus({ preventScroll: true });
    },
  );

  const closeAll = (reason: ContextMenuChangeEventReason, event?: Event) => {
    if (!open()) return;
    const changed = commit(false, reason, event);
    // cancel() 之后菜单并没有真的关闭，因此也不该动焦点
    if (!changed) return;
    closedInternally = true;
    // 点击菜单外部时焦点应该留在用户刚点的目标上,不能把焦点抢回触发器。
    if (reason !== "outside-press" && finalFocus()) restoreFocus();
  };

  const isInsideMenu = (node: Node | null): boolean => {
    if (!node || !(node instanceof Element)) return false;
    for (const el of menuElements) {
      if (el.contains(node)) return true;
    }
    return false;
  };

  const isInsideTrigger = (node: Node | null): boolean => {
    if (!node || !(node instanceof Element)) return false;
    return !!trigger()?.contains(node);
  };

  const registerMenuElement = (el: HTMLElement) => {
    menuElements.add(el);
    return () => {
      menuElements.delete(el);
    };
  };

  useEscapeLayer({
    enabled: open,
    onEscape: (event) => closeAll("escape-key", event),
  });

  // 打开期间绑定 document 级监听:点击外部/再次右键外部关闭。
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return;

      const onPointerDown = (e: PointerEvent) => {
        // 右键交给 contextmenu 处理:否则会先被这里关掉、又被触发器重新打开,
        // 中间闪一帧。
        if (e.button === 2) return;
        // 注意这里不把触发器算作"内部":菜单打开时左键点触发器应当关闭菜单。
        if (!isInsideMenu(e.target as Node | null)) {
          closeAll("outside-press", e);
        }
      };

      const onContextMenu = (e: MouseEvent) => {
        const target = e.target as Node | null;
        // 在触发器上再次右键只更新锚点,由触发器自己的 contextmenu 处理。
        if (!isInsideMenu(target) && !isInsideTrigger(target)) {
          closeAll("outside-press", e);
        }
      };

      document.addEventListener("pointerdown", onPointerDown, true);
      document.addEventListener("contextmenu", onContextMenu, true);
      return () => {
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("contextmenu", onContextMenu, true);
      };
    },
  );

  const ctx: ContextMenuContextValue = {
    open,
    disabled,
    loopFocus,
    orientation,
    highlightItemOnHover,
    trigger,
    setTrigger,
    anchor,
    contentId,
    triggerId,
    finalFocus,
    setFinalFocus,
    openAt,
    closeAll,
    registerMenuElement,
    isInsideMenu,
  };

  return <ContextMenuContext value={ctx}>{props.children}</ContextMenuContext>;
}
