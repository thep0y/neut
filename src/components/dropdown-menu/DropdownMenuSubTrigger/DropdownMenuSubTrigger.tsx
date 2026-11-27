import {
  createEffect,
  createMemo,
  createSignal,
  createTrackedEffect,
  omit,
  onSettled,
} from "solid-js";
import { ChevronRight } from "@lucide/solid";
import { clsx, createRefEffect } from "~/utils";
import { useContextMenuSubmenu } from "~/components/context-menu/context-menu.context";
import { useContextMenuEntry } from "~/components/context-menu/context-menu.entry";
import { dropdownMenuSubTriggerClass } from "../dropdown-menu.styles";
import type { DropdownMenuSubTriggerProps } from "./DropdownMenuSubTrigger.types";

export function DropdownMenuSubTrigger(props: DropdownMenuSubTriggerProps) {
  const submenu = useContextMenuSubmenu("DropdownMenuSubTrigger");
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
    component: "DropdownMenuSubTrigger",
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

  let openedViaParent = false;
  // 保留单阶段 tracked 回调：同一回调里要按条件读 openPopupState / open 并立即
  // 调 setOpen；setOpen 内部会读 props 与 trigger，搬进 apply 会触发严格读取告警。
  createTrackedEffect(() => {
    const state = submenu.parentPopup.openPopupState();
    if (state?.id === entry.id) {
      openedViaParent = true;
      return;
    }
    if (openedViaParent && submenu.open()) {
      openedViaParent = false;
      submenu.setOpen(false, state ? "sibling-open" : "list-navigation");
      return;
    }
    openedViaParent = submenu.open() ? openedViaParent : false;
  });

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
    <div
      ref={createRefEffect((el) => {
        setElement(el);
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
      data-slot="dropdown-menu-sub-trigger"
      data-inset={props.inset ? "" : undefined}
      data-open={submenu.open() ? "" : undefined}
      data-highlighted={entry.isActive() ? "" : undefined}
      data-disabled={disabled() ? "" : undefined}
      aria-disabled={disabled() ? "true" : undefined}
      onClick={handleClick}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerMove={() => entry.highlight()}
      class={clsx(dropdownMenuSubTriggerClass, props.class)}
      {...rest()}
    >
      {props.children}
      <ChevronRight class="ml-auto" />
    </div>
  );
}
