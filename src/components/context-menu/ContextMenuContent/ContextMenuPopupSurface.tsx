import {
  createEffect,
  createMemo,
  createSignal,
  Show,
  type Accessor,
} from "solid-js";
import { Portal, type JSX } from "@solidjs/web";
import { getAlignment } from "~/lib";
import { callEventHandler, cn, createRefEffect } from "~/utils";
import { ScrollArrows } from "~/components/scroll-arrows";
import { usePresence } from "~/hooks";
import type {
  ContextMenuOrientation,
  ContextMenuSide,
} from "../context-menu.types";
import { ContextMenuPopupContext } from "../context-menu.context";
import { useContextMenuPortal } from "../ContextMenuPortal/ContextMenuPortal.context";
import {
  getContextMenuTransformOrigin,
  resolveContextMenuDataSide,
} from "../context-menu.utils";
import type { ContextMenuPopupRuntime } from "./useContextMenuContent";

/**
 * popup 的视觉样式,直接对齐 shadcn base 版 `ContextMenuContent`。
 * 默认圆角用 base-nova 的 rounded-lg,与本项目 Popover/Select 的观感一致。
 */
const CONTENT_CLASS = cn(
  "z-50 max-h-(--available-height) min-w-36 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none",
  "no-scrollbar [&::-webkit-scrollbar]:hidden",
  "data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
  "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
  "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
);

interface ContextMenuPopupSurfaceProps {
  runtime: ContextMenuPopupRuntime;
  /** popup 上的 data-slot 值(根菜单 / 子菜单不同) */
  dataSlot: string;
  /** positioner 上的 data-slot 值,默认 context-menu-positioner */
  positionerSlot?: string;
  contentId: string;
  /** 触发器的稳定 id，用于 aria-labelledby */
  labelledBy?: string;
  orientation?: Accessor<ContextMenuOrientation>;
  disabled?: Accessor<boolean>;
  open: Accessor<boolean>;
  side: Accessor<ContextMenuSide>;
  dir: Accessor<"ltr" | "rtl" | "auto" | undefined>;
  registerMenuElement: (el: HTMLElement) => () => void;
  class?: JSX.ClassValue;
  style?: JSX.CSSProperties;
  onKeyDown?: (e: KeyboardEvent) => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  children: JSX.Element;
  /** 其余透传到 popup 元素的属性 */
  rest: Record<string, unknown>;
  /** 是否把 hide 中间件的 referenceHidden 用于隐藏定位层（Dropdown 使用） */
  consumeHide?: boolean;
  /** Portal 挂载容器，默认 body */
  container?: Element | ShadowRoot;
}

/**
 * 菜单浮层的展示骨架,根菜单与子菜单共用。
 *
 * 结构分两层(与 Popover/Select 一致):外层只负责 translate 定位,内层负责
 * 视觉样式与进出场动画。同一个元素不能既用 transform 定位又用 transform 做
 * 缩放动画,否则动画播放期间会把定位 transform 整个顶掉。
 */
export function ContextMenuPopupSurface(props: ContextMenuPopupSurfaceProps) {
  const runtime = props.runtime;
  const container = props.container ?? useContextMenuPortal();
  // 菜单类浮层：有 data-closed 动画时等 animationend，没有动画（jsdom、
  // 用户禁用动画）就立即卸载，避免为不存在的动画白等 300ms。
  const mounted = usePresence({
    visible: props.open,
    element: runtime.popupEl,
    skipWhenNoAnimation: true,
  });
  const referenceHidden = createMemo(
    () => props.consumeHide && runtime.pos.referenceHidden(),
  );

  // 打开时延迟一帧再触发进场动画,给首次定位计算留出时间,避免"先出现在
  // 旧位置再跳过去"。
  const [animationState, setAnimationState] = createSignal<"open" | "closed">(
    "closed",
  );

  createEffect(
    () => props.open(),
    (open) => {
      if (!open) {
        setAnimationState("closed");
        return;
      }

      const raf = requestAnimationFrame(() => setAnimationState("open"));
      return () => cancelAnimationFrame(raf);
    },
  );

  // popup 挂载后聚焦它并高亮第一项(键盘事件依赖 popup 持有焦点)。
  createEffect(
    () => ({ open: props.open(), popup: runtime.popupEl() }),
    ({ open, popup }) => {
      if (open && popup) runtime.setupOnOpen();
    },
  );

  const placement = () => runtime.placement();
  const dataSide = () =>
    resolveContextMenuDataSide(props.side(), placement(), props.dir());
  const dataAlign = () => getAlignment(placement()) ?? "center";
  const transformOrigin = () => getContextMenuTransformOrigin(placement());

  return (
    <Show when={mounted()}>
      <Portal mount={container}>
        <div
          ref={createRefEffect((el) => {
            runtime.setPositionerEl(el);
            const unregister = props.registerMenuElement(el);

            return () => {
              unregister();
              runtime.setPositionerEl(undefined);
            };
          })}
          data-slot={props.positionerSlot ?? "context-menu-positioner"}
          data-side={dataSide()}
          data-align={dataAlign()}
          data-hidden={referenceHidden() ? "" : undefined}
          class="isolate z-50 outline-none"
          style={{
            ...runtime.pos.floatingStyles(),
            "z-index": 50,
            opacity: runtime.pos.isPositioned() && !referenceHidden() ? 1 : 0,
          }}
        >
          <div
            ref={createRefEffect((el) => {
              runtime.setPopupEl(el);

              return () => runtime.setPopupEl(undefined);
            })}
            id={props.contentId}
            role="menu"
            aria-labelledby={props.labelledBy}
            aria-orientation={props.orientation?.() ?? "vertical"}
            aria-disabled={props.disabled?.() ? "true" : undefined}
            dir={props.dir()}
            tabindex={-1}
            data-slot={props.dataSlot}
            data-open={animationState() === "open" ? "" : undefined}
            data-closed={animationState() === "closed" ? "" : undefined}
            data-side={dataSide()}
            data-align={dataAlign()}
            aria-activedescendant={runtime.popupCtx.activeId()}
            class={cn(CONTENT_CLASS, props.class)}
            style={{
              "transform-origin": transformOrigin(),
              "--transform-origin": transformOrigin(),
              "max-height":
                runtime.availableHeight() != null
                  ? `${runtime.availableHeight()}px`
                  : undefined,
              "--available-height":
                runtime.availableHeight() != null
                  ? `${runtime.availableHeight()}px`
                  : undefined,
              ...(typeof props.style === "object" ? props.style : undefined),
            }}
            onKeyDown={(e) => {
              callEventHandler(props.onKeyDown, e);
              if (!e.defaultPrevented) runtime.onKeyDown(e);
            }}
            onPointerEnter={() => props.onPointerEnter?.()}
            onPointerLeave={() => props.onPointerLeave?.()}
            {...(props.rest as Record<
              string,
              string | number | boolean | undefined
            >)}
          >
            <ContextMenuPopupContext value={runtime.popupCtx}>
              {props.children}
            </ContextMenuPopupContext>
          </div>
          <ScrollArrows
            target={runtime.popupEl}
            upClass="rounded-t-lg"
            downClass="rounded-b-lg"
          />
        </div>
      </Portal>
    </Show>
  );
}
