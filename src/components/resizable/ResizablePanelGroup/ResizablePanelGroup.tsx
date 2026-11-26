import { onCleanup, omit, createMemo } from "solid-js";
import { clsx, createRefEffect, mergeDefaults } from "~/utils";
import { ResizablePanelGroupContext } from "../resizable.context";
import type { ResizablePanelGroupProps } from "../resizable.types";
import { useResizablePanelGroup } from "../useResizablePanelGroup";
import { useDragCursor } from "./useDragCursor";

/**
 * 可调整布局的根：声明排列方向与初始/持久化布局，向下提供 context。
 * 子节点按 `Panel / Handle / Panel ...` 交替组合。
 *
 * 布局引擎在 `useResizablePanelGroup`，拖拽光标在 `useDragCursor`，
 * 本文件只负责默认值合并与框架渲染。
 */
export function ResizablePanelGroup(props: ResizablePanelGroupProps) {
  const merged = mergeDefaults(
    { orientation: "horizontal" as const, keyboardResizeBy: 10 },
    props,
  );
  const rest = createMemo(() => ({
    ...omit(
      merged,
      "class",
      "orientation",
      "defaultLayout",
      "onLayoutChange",
      "autoSaveId",
      "storage",
      "keyboardResizeBy",
      "children",
    ),
  }));

  const ctx = useResizablePanelGroup({
    orientation: () => merged.orientation,
    defaultLayout: () => merged.defaultLayout,
    onLayoutChange: (next) => merged.onLayoutChange?.(next),
    autoSaveId: () => merged.autoSaveId,
    storage: () => merged.storage,
    keyboardResizeBy: () => merged.keyboardResizeBy,
  });

  useDragCursor(ctx.dragging, () => merged.orientation);

  return (
    <ResizablePanelGroupContext value={ctx}>
      <div
        {...rest()}
        ref={createRefEffect((el) => {
          ctx.setGroupElement(el);

          return () => ctx.setGroupElement(undefined);
        })}
        data-slot="resizable-panel-group"
        role="group"
        data-orientation={merged.orientation}
        data-dragging={ctx.dragging() ? "" : undefined}
        class={[
          clsx(
            "flex h-full w-full data-[orientation=vertical]:flex-col",
            merged.class,
          ),
        ]}
      >
        {merged.children}
      </div>
    </ResizablePanelGroupContext>
  );
}
