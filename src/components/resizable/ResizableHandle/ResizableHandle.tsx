import { Show, createSignal, omit, merge } from "solid-js";
import {
  callEventHandler,
  cn,
  createRefEffect,
  forwardRef,
  mergeRefs,
} from "~/utils";
import { useResizablePanelGroupContext } from "../resizable.context";
import { gripClasses, handleClasses } from "./ResizableHandle.styles";
import { useResizableHandle } from "./useResizableHandle";
import type { ResizableHandleProps } from "../resizable.types";
import { pairConstraintsOf } from "../resizable.constraints";
import { pairBounds } from "../resizable.resize";

/**
 * 两个面板之间的分隔条:支持拖拽、方向键、Home/End、Enter/Space 折叠。
 * 默认只有 1px 可见线,靠 `::after` 扩大命中区域;`withHandle` 时显示抓手。
 */
export function ResizableHandle(props: ResizableHandleProps) {
  const ctx = useResizablePanelGroupContext("ResizableHandle");
  const merged = merge({ disabled: false, withHandle: false }, props);
  const rest = omit(
    merged,
    "class",
    "id",
    "disabled",
    "withHandle",
    "onDragging",
    "onPointerDown",
    "onPointerMove",
    "onPointerUp",
    "onPointerCancel",
    "onLostPointerCapture",
    "onKeyDown",
    "ref",
    "children",
  );

  const [element, setElement] = createSignal<HTMLElement>();
  const adjacent = () => {
    const el = element();
    return el ? ctx.resolveAdjacent(el) : undefined;
  };
  const bounds = () => {
    const current = adjacent();
    if (!current) return { min: 0, max: 100 };
    const { lo, hi } = pairBounds(
      pairConstraintsOf(current.prev, current.next),
      current.total,
    );
    return { min: Math.round(lo), max: Math.round(hi) };
  };

  const handlers = useResizableHandle({
    disabled: () => merged.disabled,
    onDragging: (dragging) => merged.onDragging?.(dragging),
  });

  // 分隔条方向与 group 垂直:group 横向时是一条竖线
  const separatorOrientation = () =>
    ctx.orientation() === "horizontal" ? "vertical" : "horizontal";

  return (
    <div
      {...rest}
      ref={mergeRefs(
        createRefEffect((el) => {
          setElement(el);

          return () => setElement(undefined);
        }),
        forwardRef<HTMLDivElement>(() => merged.ref as never),
      )}
      id={merged.id}
      role="separator"
      aria-orientation={separatorOrientation()}
      aria-valuenow={Math.round(adjacent()?.prevSize ?? 0)}
      aria-valuemin={bounds().min}
      aria-valuemax={bounds().max}
      tabindex={merged.disabled ? -1 : 0}
      data-slot="resizable-handle"
      data-orientation={ctx.orientation()}
      data-disabled={merged.disabled ? "" : undefined}
      data-dragging={ctx.dragging() ? "" : undefined}
      onPointerDown={(event) => {
        callEventHandler(merged.onPointerDown, event);
        if (!event.defaultPrevented) handlers.onPointerDown(event);
      }}
      onPointerMove={(event) => {
        callEventHandler(merged.onPointerMove, event);
        if (!event.defaultPrevented) handlers.onPointerMove(event);
      }}
      onPointerUp={(event) => {
        callEventHandler(merged.onPointerUp, event);
        if (!event.defaultPrevented) handlers.onPointerUp(event);
      }}
      onPointerCancel={(event) => {
        callEventHandler(merged.onPointerCancel, event);
        // 取消/丢失 capture 必须执行内部清理，即使调用方 preventDefault。
        handlers.onPointerCancel(event);
      }}
      onLostPointerCapture={(event) => {
        callEventHandler(merged.onLostPointerCapture, event);
        handlers.onLostPointerCapture(event);
      }}
      onKeyDown={(event) => {
        callEventHandler(merged.onKeyDown, event);
        if (!event.defaultPrevented) handlers.onKeyDown(event);
      }}
      class={[cn(handleClasses, merged.class)]}
    >
      <Show when={merged.withHandle}>
        <div class={gripClasses} />
      </Show>
      {merged.children}
    </div>
  );
}
