import { Show, omit } from "solid-js";
import { Portal } from "@solidjs/web";
import { getAlignment, getSide, getTransformOrigin } from "~/lib";
import { callEventHandler, cn, createRefEffect } from "~/utils";
import { useHoverCardContent } from "./useHoverCardContent";
import type { HoverCardContentProps } from "../hover-card.types";

/**
 * HoverCard 浮层:Portal 到 body,position:fixed 定位。
 * 内容可交互——鼠标移入取消关闭计时(keepOpen),移出才走 closeDelay。
 */
export function HoverCardContent(props: HoverCardContentProps) {
  const { ctx, pos, isVisible, mounted, animationState, setContentElement } =
    useHoverCardContent(() => props);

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
    "onMouseEnter",
    "onMouseLeave",
    "onFocusIn",
    "onFocusOut",
  );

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
            opacity: isVisible() && pos.isPositioned() ? 1 : 0,
            "pointer-events": isVisible() ? "auto" : "none",
          }}
        >
          <div
            {...rest}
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
            onFocusIn={(event) => {
              ctx.keepOpen();
              callEventHandler(props.onFocusIn, event);
            }}
            onFocusOut={(event) => {
              callEventHandler(props.onFocusOut, event);
              if (event.defaultPrevented) return;
              const related = event.relatedTarget as Node | null;
              const keepOpen =
                related !== null &&
                (ctx.floating()?.contains(related) ||
                  ctx.reference()?.contains(related));
              if (!keepOpen) ctx.closeImmediate("focus", event);
            }}
            data-slot="hover-card-content"
            data-state={animationState()}
            data-side={getSide(pos.placement())}
            data-align={getAlignment(pos.placement()) ?? "center"}
            onMouseEnter={(event) => {
              ctx.keepOpen();
              callEventHandler(props.onMouseEnter, event);
            }}
            onMouseLeave={(event) => {
              ctx.requestClose(undefined, "hover", event);
              callEventHandler(props.onMouseLeave, event);
            }}
            style={{
              "transform-origin": getTransformOrigin(pos.placement()),
              ...(typeof props.style === "object" ? props.style : undefined),
            }}
            class={cn(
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
