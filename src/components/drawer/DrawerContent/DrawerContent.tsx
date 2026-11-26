import {
  Show,
  createTrackedEffect,
  createSignal,
  onCleanup,
  omit,
  createMemo,
} from "solid-js";
import { Portal } from "@solidjs/web";
import { clsx, createRefEffect } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import { DrawerOverlay } from "../DrawerOverlay";
import { DrawerSwipeHandle } from "../DrawerSwipeHandle";
import {
  closedTransform,
  drawerPopupBase,
  drawerPopupDirectionClass,
  isHorizontal,
} from "./DrawerContent.styles";
import type { DrawerContentProps } from "./DrawerContent.types";
import { useDrawerSwipe } from "./useDrawerSwipe";

/**
 * DrawerContent：组合 Portal + Overlay + Viewport + Popup + Content。
 * 打开/关闭用 transform 过渡（按方向把面板移出视口），拖拽期间改用位移。
 */
export function DrawerContent(props: DrawerContentProps) {
  const ctx = useDrawerContext("DrawerContent");
  const rest = createMemo(() => ({ ...omit(props, "class", "children") }));
  const swipe = useDrawerSwipe(ctx);
  const [entered, setEntered] = createSignal(false);

  const direction = () => ctx.swipeDirection();
  const horizontal = () => isHorizontal(direction());
  const axis = () => (horizontal() ? "x" : "y");
  const visible = () => ctx.open() && entered();

  // 每次打开：先以"关闭"位置挂载，rAF 后切到打开位置，触发出场过渡
  createTrackedEffect(() => {
    const cleanupFns: (() => void)[] = [];
    if (ctx.show()) {
      setEntered(false);
      const raf = requestAnimationFrame(() => setEntered(true));
      cleanupFns.push(() => cancelAnimationFrame(raf));
    } else {
      setEntered(false);
    }

    return () => {
      for (const cleanup of cleanupFns) cleanup();
    };
  });

  // 打开后聚焦面板（键盘事件依赖它）
  createTrackedEffect(() => {
    if (visible()) ctx.popup()?.focus({ preventScroll: true });
  });

  const transform = () => {
    if (swipe.dragging()) {
      return `translate3d(${swipe.dragX()}px, ${swipe.dragY()}px, 0)`;
    }
    return visible() ? "translate3d(0, 0, 0)" : closedTransform(direction());
  };

  return (
    <Show when={ctx.show()}>
      <Portal>
        <Show when={ctx.modal()}>
          <DrawerOverlay />
        </Show>
        <div
          data-slot="drawer-viewport"
          data-modal={ctx.modal() ? "true" : "false"}
          class="pointer-events-none fixed inset-0 z-50 select-none data-[modal=true]:pointer-events-auto"
        >
          <div
            {...rest()}
            ref={createRefEffect((el) => {
              ctx.setPopup(el);
              const detachSwipe = swipe.attach(el);
              return () => {
                detachSwipe();
                ctx.setPopup(undefined);
              };
            })}
            id={ctx.contentId}
            role="dialog"
            aria-modal={ctx.modal() ? "true" : undefined}
            aria-labelledby={ctx.titleId()}
            aria-describedby={ctx.descriptionId()}
            tabindex={-1}
            data-slot="drawer-popup"
            data-state={ctx.open() ? "open" : "closed"}
            data-swipe-axis={axis()}
            data-swipe-direction={direction()}
            data-swiping={swipe.dragging() ? "" : undefined}
            style={{
              transform: transform(),
              transition: swipe.dragging()
                ? "none"
                : "transform 450ms cubic-bezier(0.32, 0.72, 0, 1)",
            }}
            class={[
              clsx(
                drawerPopupBase,
                drawerPopupDirectionClass(direction()),
                props.class,
              ),
            ]}
            onTransitionEnd={(event) => {
              if (event.target !== event.currentTarget) return;
              if (!ctx.open()) {
                ctx.restoreFocus();
                ctx.setShow(false);
              }
            }}
          >
            <Show when={ctx.showSwipeHandle()}>
              <DrawerSwipeHandle />
            </Show>
            <div
              data-slot="drawer-content"
              class="flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain"
            >
              {props.children}
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  );
}
