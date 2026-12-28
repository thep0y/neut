import {
  createEffect,
  createSignal,
  onSettled,
  untrack,
  type Accessor,
} from "solid-js";
import {
  useContextMenuRadioGroup,
  useContextMenuSubmenu,
} from "./context-menu.context";
import { useContextMenuEntry } from "./context-menu.entry";
import { createChangeEventDetails } from "./context-menu.utils";
import type {
  ContextMenuChangeEventDetails,
  ContextMenuChangeEventReason,
} from "./context-menu.types";

/**
 * ContextMenu 与 DropdownMenu 共用的「菜单项」行为。
 *
 * 两个菜单在交互语义上完全一致（焦点在容器上、用 aria-activedescendant
 * 高亮；点击后按 closeOnClick 决定是否关闭；选中类条目统一走
 * ChangeEventDetails 的 cancel 语义），此前这些逻辑在两边逐字复制，
 * 修改一个菜单很容易漏掉另一个。这里只抽**行为**：渲染、样式类与
 * data-slot 仍由各自组件负责。
 */

interface MenuEntryOptions {
  /** 组件名，用于 context 缺失时的中文报错 */
  component: string;
  disabled: () => boolean;
  label: () => string | undefined;
}

/** 普通菜单项：点击后按 shouldClose 决定是否关闭整个菜单 */
interface UseMenuActionItemOptions extends MenuEntryOptions {
  shouldClose: () => boolean;
  onClick?: (event: MouseEvent) => void;
}

export function useMenuActionItem(options: UseMenuActionItemOptions) {
  const [element, setElement] = createSignal<HTMLDivElement>();
  const entry = useContextMenuEntry({
    component: options.component,
    element,
    disabled: options.disabled,
    label: options.label,
  });

  const handleClick = (event: MouseEvent) => {
    if (options.disabled()) return;
    options.onClick?.(event);
    if (event.defaultPrevented) return;
    if (options.shouldClose()) entry.popup.closeAll("item-press", event);
  };

  return { element, setElement, entry, handleClick };
}

/** 可勾选项：内部维护非受控状态，受控时只回调 */
interface UseMenuCheckableItemOptions extends MenuEntryOptions {
  checked: () => boolean | undefined;
  defaultChecked: () => boolean;
  onCheckedChange?: (
    checked: boolean,
    details: ContextMenuChangeEventDetails<ContextMenuChangeEventReason>,
  ) => void;
  shouldClose: () => boolean;
  onClick?: (event: MouseEvent) => void;
}

export function useMenuCheckableItem(options: UseMenuCheckableItemOptions) {
  // 默认勾选只读一次作为初始值：untrack 声明一次性快照，
  // 父级后续改 defaultChecked 不覆盖本地勾选状态（setter 覆盖成本地状态）。
  const [internalChecked, setInternalChecked] = createSignal(
    untrack(() => options.defaultChecked()),
  );
  const checked = () =>
    options.checked() !== undefined ? !!options.checked() : internalChecked();

  const [element, setElement] = createSignal<HTMLDivElement>();
  const entry = useContextMenuEntry({
    component: options.component,
    element,
    disabled: options.disabled,
    label: options.label,
  });

  const handleClick = (event: MouseEvent) => {
    if (options.disabled()) return;
    options.onClick?.(event);
    if (event.defaultPrevented) return;

    const next = !checked();
    const details = createChangeEventDetails("item-press", event, element());
    options.onCheckedChange?.(next, details);
    if (details.isCanceled) return;

    if (options.checked() === undefined) setInternalChecked(next);
    if (options.shouldClose()) entry.popup.closeAll("item-press", event);
  };

  return { element, setElement, entry, checked, handleClick };
}

/** 单选项：选中状态由所属 RadioGroup 决定 */
interface UseMenuRadioItemOptions extends Omit<MenuEntryOptions, "disabled"> {
  value: string;
  disabled?: () => boolean;
  shouldClose: () => boolean;
  onClick?: (event: MouseEvent) => void;
}

export function useMenuRadioItem(options: UseMenuRadioItemOptions) {
  const group = useContextMenuRadioGroup(options.component);
  const disabled = () => !!options.disabled?.() || group.disabled();
  const checked = () => group.value() === options.value;

  const [element, setElement] = createSignal<HTMLDivElement>();
  const entry = useContextMenuEntry({
    component: options.component,
    element,
    disabled,
    label: options.label,
  });

  const handleClick = (event: MouseEvent) => {
    if (disabled()) return;
    options.onClick?.(event);
    if (event.defaultPrevented) return;

    if (!group.setValue(options.value, event)) return;
    if (options.shouldClose()) entry.popup.closeAll("item-press", event);
  };

  return { element, setElement, entry, disabled, checked, handleClick };
}

/** 子菜单触发器：悬停延迟展开、离开延迟收起、点击切换、父级联动关闭 */
interface UseMenuSubTriggerOptions extends MenuEntryOptions {
  openOnHover: () => boolean;
  delay: () => number | undefined;
  closeDelay: () => number | undefined;
  onClick?: (event: MouseEvent) => void;
}

export function useMenuSubTrigger(options: UseMenuSubTriggerOptions) {
  const submenu = useContextMenuSubmenu(options.component);
  const disabled = () => options.disabled() || submenu.disabled();

  const [element, setElement] = createSignal<HTMLDivElement>();
  const entry = useContextMenuEntry({
    component: options.component,
    element,
    disabled,
    label: options.label,
    hasPopup: () => true,
    openPopup: (reason, event) => submenu.openSubmenu(reason, event),
  });

  let openTimer: number | undefined;
  const clearOpenTimer = () => {
    if (openTimer !== undefined) {
      window.clearTimeout(openTimer);
      openTimer = undefined;
    }
  };

  // 注册自身的 item id；卸载时同时清掉未到期的悬停打开定时器。
  onSettled(() => {
    submenu.setItemId(entry.id);
    return () => {
      clearOpenTimer();
      submenu.setItemId(undefined);
    };
  });

  let openedViaParent = false;
  // compute 收集父浮层状态与自身 open；apply 只做边沿处理。setOpen 内部读
  // trigger/props，属于命令式调用，显式 untrack 以保持"只取当前值"语义。
  createEffect(
    () => {
      const state = submenu.parentPopup.openPopupState();
      return { parentId: state?.id, hasParentState: state !== undefined };
    },
    (state) => {
      if (state.parentId === entry.id) {
        openedViaParent = true;
        return;
      }
      // 受控 open / defaultOpen 不经过父浮层打开，起初没有被登记；
      // 一旦父浮层已经有了别的子菜单，这个仍开着的子菜单必须让位。
      if (state.hasParentState) {
        openedViaParent = false;
        if (!untrack(() => submenu.open())) return;
        untrack(() => submenu.setOpen(false, "sibling-open"));
        return;
      }
      if (!openedViaParent) return;
      openedViaParent = false;
      // 走到这里 parent state 已被清空（上面的 hasParentState 分支已提前返回），
      // 因此关闭原因固定为 list-navigation。
      if (!untrack(() => submenu.open())) return;
      untrack(() => submenu.setOpen(false, "list-navigation"));
    },
  );

  createEffect(
    () => submenu.open(),
    (isOpen) => {
      if (isOpen) clearOpenTimer();
    },
  );

  // 根菜单关闭后，之前悬停排队的定时器不能再把子菜单打开。
  createEffect(
    () => submenu.root.open(),
    (isOpen) => {
      if (!isOpen) clearOpenTimer();
    },
  );

  const handlePointerEnter = () => {
    entry.highlight();
    submenu.cancelClose();
    if (disabled()) return;
    if (options.openOnHover() === false || submenu.open()) return;
    clearOpenTimer();
    openTimer = window.setTimeout(() => {
      openTimer = undefined;
      submenu.openSubmenu("trigger-hover");
    }, options.delay() ?? 100);
  };

  const handlePointerLeave = () => {
    clearOpenTimer();
    if (submenu.open()) submenu.scheduleClose(options.closeDelay() ?? 0);
  };

  const handleClick = (event: MouseEvent) => {
    if (disabled()) return;
    options.onClick?.(event);
    if (event.defaultPrevented) return;

    if (submenu.open()) submenu.closeSubmenu("trigger-press", event, false);
    else submenu.openSubmenu("trigger-press", event);
  };

  /** 交给 createRefEffect：注册元素与 submenu 的 trigger 引用，卸载时清理 */
  const attachElement = (el: HTMLDivElement) => {
    setElement(el);
    submenu.setTrigger(el);
    return () => {
      setElement(undefined);
      submenu.setTrigger(undefined);
    };
  };

  return {
    element: element as Accessor<HTMLDivElement | undefined>,
    attachElement,
    entry,
    disabled,
    submenu,
    handleClick,
    handlePointerEnter,
    handlePointerLeave,
  };
}
