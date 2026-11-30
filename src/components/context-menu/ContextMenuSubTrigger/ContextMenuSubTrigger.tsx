import {
  createEffect,
  createMemo,
  createSignal,
  omit,
  onSettled,
  untrack,
} from "solid-js";
import { ChevronRight } from "@lucide/solid";
import { clsx, createRefEffect } from "~/utils";
import { useContextMenuSubmenu } from "../context-menu.context";
import { useContextMenuEntry } from "../context-menu.entry";
import { contextMenuSubTriggerClass } from "../context-menu.styles";
import type { ContextMenuSubTriggerProps } from "./ContextMenuSubTrigger.types";

/**
 * 打开子菜单的菜单项。内置一个右向箭头(和 shadcn 一致),
 * 悬停 `delay` 毫秒后打开,点击切换,右方向键由父浮层的键盘处理逻辑打开。
 */
export function ContextMenuSubTrigger(props: ContextMenuSubTriggerProps) {
  const submenu = useContextMenuSubmenu("ContextMenuSubTrigger");
  const rest = createMemo(() => ({
    ...omit(
      props,
      "class",
      "children",
      "inset",
      "disabled",
      "label",
      "openOnHover",
      "delay",
      "closeDelay",
      "onClick",
    ),
  }));

  const disabled = () => !!props.disabled || submenu.disabled();

  const [element, setElement] = createSignal<HTMLDivElement>();

  const entry = useContextMenuEntry({
    component: "ContextMenuSubTrigger",
    element,
    disabled,
    label: () => props.label,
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

  // 父浮层里"当前打开的子菜单"一旦不是自己(比如高亮移到了别的项),
  // 就同步关掉自己,保证同一时间只有一个子菜单。
  // `openedViaParent` 用来区分"由本触发器经父浮层打开的"与"受控模式直接打开的",
  // 后者不会被这里的同步逻辑误关。
  let openedViaParent = false;
  // compute 收集父浮层状态与自身 open；apply 只做边沿处理。setOpen 内部读
  // trigger/props，属于命令式调用，显式 untrack 以保持"只取当前值"语义。
  createEffect(
    () => {
      const state = submenu.parentPopup.openPopupState();
      return {
        parentId: state?.id,
        hasParentState: state !== undefined,
      };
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
      // `open` 只在 apply 阶段读一次：若把它放进 compute，effect 就会在
      // 自己写 internalOpen 后又因 open memo 变化重跑（EFFECT_WRITES_OWN_SOURCE，
      // 中间还会渲染一帧旧状态）。这里只做"当前值"判断，用 untrack 明确语义。
      if (!untrack(() => submenu.open())) return;
      // 走到这里 parent state 已被清空（上面的 hasParentState 分支已提前返回），
      // 因此关闭原因固定为 list-navigation。
      untrack(() => submenu.setOpen(false, "list-navigation"));
    },
  );

  // 子菜单一旦（以任何方式）打开就撤销还在等待的悬停定时器，
  // 否则它会在之后触发 openSubmenu，把刚关掉的子菜单又打开。
  createEffect(
    () => submenu.open(),
    (isOpen) => {
      if (isOpen) clearOpenTimer();
    },
  );

  const handlePointerEnter = () => {
    entry.highlight();
    submenu.cancelClose();
    if (disabled()) return;
    if (props.openOnHover === false || submenu.open()) return;
    clearOpenTimer();
    openTimer = window.setTimeout(() => {
      openTimer = undefined;
      submenu.openSubmenu("trigger-hover");
    }, props.delay ?? 100);
  };

  const handlePointerLeave = () => {
    clearOpenTimer();
    if (submenu.open()) submenu.scheduleClose(props.closeDelay ?? 0);
  };

  const handleClick = (e: MouseEvent) => {
    if (disabled()) return;
    props.onClick?.(e);
    if (e.defaultPrevented) return;

    if (submenu.open()) {
      submenu.closeSubmenu("trigger-press", e, false);
    } else {
      submenu.openSubmenu("trigger-press", e);
    }
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 菜单项/选项的键盘由外层容器统一处理（焦点留在容器上、用 aria-activedescendant 高亮），条目自身不持有焦点
    <div
      ref={createRefEffect((el) => {
        setElement(el);
        // 子菜单以触发器元素为定位锚点,必须登记到 SubmenuContext,
        // 否则 SubContent 的 positioner 拿不到 reference,浮层会停在
        // 未定位状态(opacity:0)或落到错误坐标。
        submenu.setTrigger(el);

        return () => {
          setElement(undefined);
          submenu.setTrigger(undefined);
        };
      })}
      id={entry.id}
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={submenu.open() ? "true" : "false"}
      tabindex={-1}
      data-slot="context-menu-sub-trigger"
      data-inset={props.inset ? "" : undefined}
      data-open={submenu.open() ? "" : undefined}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={disabled() ? "" : undefined}
      aria-disabled={disabled() ? "true" : undefined}
      onClick={handleClick}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerMove={() => entry.highlight()}
      class={clsx(contextMenuSubTriggerClass, props.class)}
      {...rest()}
    >
      {props.children}
      <ChevronRight class="ml-auto" />
    </div>
  );
}
