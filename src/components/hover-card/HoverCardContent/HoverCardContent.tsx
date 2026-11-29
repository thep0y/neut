import { Show, omit, createMemo } from "solid-js";
import { Portal } from "@solidjs/web";
import { getAlignment, getSide, getTransformOrigin } from "~/lib";
import { callEventHandler, clsx, createRefEffect } from "~/utils";
import { useHoverCardContent } from "./useHoverCardContent";
import type { HoverCardContentProps } from "../hover-card.types";

/**
 * HoverCard 浮层:Portal 到 body,position:fixed 定位。
 * 内容可交互——鼠标移入取消关闭计时(keepOpen),移出才走 closeDelay。
 */
export function HoverCardContent(props: HoverCardContentProps) {
  const { ctx, pos, mounted, animationState, setContentElement } =
    useHoverCardContent(() => props);

  const rest = createMemo(() => ({
    ...omit(
      props,
      "side",
      "align",
      "sideOffset",
      "alignOffset",
      "collisionPadding",
      "class",
      "style",
      "children",
      "onMouseEnter",
      "onMouseLeave",
    ),
  }));

  return (
    <Show when={mounted()}>
      <Portal>
        <div
          ref={createRefEffect((el) => {
            ctx.setFloating(el);

            return () => ctx.setFloating(undefined);
          })}
          data-placement={pos.placement()}
          style={{
            ...pos.floatingStyles(),
            "z-index": 1000,
            opacity: pos.isPositioned() ? 1 : 0,
          }}
        >
          <div
            {...rest()}
            ref={setContentElement}
            id={ctx.contentId}
            role="dialog"
            tabindex={-1}
            // 没有标题部件时给一个默认可访问名；调用方可用 aria-label /
            // aria-labelledby 覆盖。
            aria-label={
              props["aria-label"] ??
              (props["aria-labelledby"] ? undefined : "Hover card")
            }
            onFocusIn={() => ctx.keepOpen()}
            data-slot="hover-card-content"
            data-state={animationState()}
            data-side={getSide(pos.placement())}
            data-align={getAlignment(pos.placement()) ?? "center"}
            onMouseEnter={(event) => {
              ctx.keepOpen();
              callEventHandler(props.onMouseEnter, event);
            }}
            onMouseLeave={(event) => {
              ctx.requestClose();
              callEventHandler(props.onMouseLeave, event);
            }}
            style={{
              "transform-origin": getTransformOrigin(pos.placement()),
              ...(typeof props.style === "object" ? props.style : undefined),
            }}
            class={clsx(
              "z-50 w-64 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none",
              "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
              "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
              "data-[side=top]:slide-in-from-bottom-2 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2",
              props.class,
            )}
          >
            {props.children}
          </div>
        </div>
      </Portal>
    </Show>
  );
}
