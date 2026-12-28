import { Show, omit, createSignal, createEffect } from "solid-js";
import { Portal } from "@solidjs/web";
import { callEventHandler, cn, createRefEffect } from "~/utils";
import { useFocusTrap, usePresence } from "~/hooks";
import { getAlignment, getSide } from "~/lib";
import { usePopoverContent } from "./usePopoverContent";
import { getPopoverTransformOrigin } from "./PopoverContent.utils";
import type { PopoverContentProps } from "./PopoverContent.types";

/**
 * Popover 的浮层内容。挂 Portal 到 body，用 position:fixed 定位。
 * 当前实现打开时挂载、关闭时直接卸载；进场动画由 data-open + RAF 驱动。
 */
export function PopoverContent(props: PopoverContentProps) {
  const { ctx, pos, animationState, isVisible } = usePopoverContent(
    () => props,
  );
  const [contentEl, setContentEl] = createSignal<HTMLElement>();
  // 关闭时先保留挂载播退场动画，animationend 或 300ms 兜底后才卸载。
  const mounted = usePresence({
    visible: () => ctx.open(),
    element: () => contentEl(),
  });
  // 自定义 id 通过 context 覆盖自动 id，使 trigger 的 aria-controls 与内容 id
  // 始终指向同一个元素；用 effect 延迟读取 props.id，避免组件体未跟踪读取，
  // 并在 id 变化/卸载时同步更新/归还自动 id。
  createEffect(
    () => props.id,
    (id) => {
      ctx.setContentIdOverride(id || undefined);
      return () => ctx.setContentIdOverride(undefined);
    },
  );
  // 焦点边界复用共享 useFocusTrap：保持原有 Tab 循环与关闭还焦语义；
  // 背景 inert 由 Popover 根组件在 modal 时统一持有，这里不重复开启。
  const { handleKeyDown } = useFocusTrap(() => ctx.open() && ctx.modal());

  // modal Popover 打开后把焦点移进内容；与 Dialog 一致，已在内容内则不抢。
  createEffect(
    () => ({ open: ctx.open(), modal: ctx.modal() }),
    ({ open, modal }) => {
      if (!open || !modal) return;
      const raf = requestAnimationFrame(() => {
        const el = contentEl();
        if (el && !el.contains(document.activeElement)) {
          el.focus({ preventScroll: true });
        }
      });
      return () => cancelAnimationFrame(raf);
    },
  );

  const rest = omit(
    props,
    "side",
    "align",
    "sideOffset",
    "alignOffset",
    "collisionPadding",
    "class",
    "style",
    "children",
    "id",
    "onKeyDown",
    // 内部语义属性：由组件按状态输出，不能被调用方 rest 覆盖；
    // role / aria-label / aria-labelledby / aria-describedby 仍允许覆盖。
    "data-slot",
    "data-open",
    "data-closed",
    "data-side",
    "data-align",
    "aria-modal",
    "tabindex",
  );

  return (
    <Show when={mounted()}>
      <Portal>
        {/*
          外层：只负责定位（position:fixed 来自 floatingStyles），不参与动画。
          内层：真正的视觉样式 + 进出场动画。分层的原因和 Select/Tooltip 相同：
          同一个元素不能同时用 transform 做定位和做动画。
        */}
        <div
          ref={createRefEffect((el) => {
            ctx.setFloating(el);
            return () => ctx.setFloating(undefined);
          })}
          data-placement={pos.placement()}
          style={{
            ...pos.floatingStyles(),
            "z-index": 50,
            opacity: Number(isVisible()) * Number(pos.isPositioned()),
            "pointer-events": isVisible() ? "auto" : "none",
          }}
        >
          <div
            id={ctx.contentId}
            aria-labelledby={ctx.titleId()}
            aria-describedby={ctx.descriptionId()}
            aria-modal={ctx.modal() ? "true" : undefined}
            // 普通 ref 回调在元素移除时不会再被调用，contentEl 会一直指向已
            // detach 的节点；createRefEffect 在内容卸载（Show 分支销毁）时
            // 通过 cleanup 清空引用。
            ref={createRefEffect<HTMLDivElement>((el) => {
              setContentEl(el);
              return () => setContentEl(undefined);
            })}
            role="dialog"
            tabindex={ctx.modal() ? -1 : undefined}
            onKeyDown={(event) => {
              callEventHandler(
                (props as { onKeyDown?: unknown }).onKeyDown,
                event,
              );
              if (ctx.modal() && !event.defaultPrevented) handleKeyDown(event);
            }}
            data-slot="popover-content"
            data-open={animationState() === "open" ? "" : undefined}
            data-closed={animationState() === "closed" ? "" : undefined}
            data-side={getSide(pos.placement())}
            data-align={getAlignment(pos.placement()) ?? "center"}
            style={{
              "transform-origin": getPopoverTransformOrigin(pos.placement()),
              ...(typeof props.style === "object" ? props.style : undefined),
            }}
            class={[
              cn(
                "z-50 flex max-h-[calc(100dvh-1rem)] w-72 max-w-[calc(100vw-1rem)] flex-col gap-2.5 overflow-x-hidden overflow-y-auto overscroll-contain rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100",
                "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
                "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
                "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
                props.class,
              ),
            ]}
            {...rest}
          >
            {props.children}
          </div>
        </div>
      </Portal>
    </Show>
  );
}
