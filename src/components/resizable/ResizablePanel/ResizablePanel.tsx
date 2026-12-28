import { createUniqueId, omit, merge, untrack } from "solid-js";
import { cn, createRefEffect, forwardRef, mergeRefs } from "~/utils";
import { useResizablePanelGroupContext } from "../resizable.context";
import { buildPanelStyleText, roundPercent } from "../resizable.utils";
import type { ResizablePanelProps } from "../resizable.types";
import { useResizablePanel } from "./useResizablePanel";

/**
 * 一个可调整的面板。尺寸以百分比权重存在引擎里，这里只把它映射成 `flex-grow`，
 * 所以拖拽只会改两个面板的 style，内容不会重渲染。
 *
 * 注册与命令式句柄逻辑在 `useResizablePanel`，本文件只负责渲染与属性透传。
 */
export function ResizablePanel(props: ResizablePanelProps) {
  const ctx = useResizablePanelGroupContext("ResizablePanel");
  const merged = merge(
    { minSize: 0, maxSize: 100, collapsible: false, collapsedSize: 0 } as const,
    props,
  );
  const rest = omit(
    merged,
    "id",
    "defaultSize",
    "minSize",
    "maxSize",
    "collapsible",
    "collapsedSize",
    "onResize",
    "onCollapse",
    "onExpand",
    "panelRef",
    "class",
    "style",
    "ref",
    "children",
  );

  // 自动 id 只用于引擎/持久化，不回写到 DOM 的 id 属性（只有显式传入才透传）。
  // id 在面板生命周期内固定：untrack 声明一次性快照，父级后续改 id 不改变引擎身份，
  // 也避免组件 body 顶层读响应式 props 触发 STRICT_READ_UNTRACKED。
  const id = untrack(() => merged.id ?? createUniqueId());
  const { size, register } = useResizablePanel({ ctx, id, local: merged });

  return (
    <div
      {...rest}
      id={merged.id}
      ref={mergeRefs(
        createRefEffect(register),
        forwardRef<HTMLDivElement>(() => merged.ref as never),
      )}
      data-slot="resizable-panel"
      data-panel-id={id}
      data-panel-size={roundPercent(size())}
      data-panel-collapsed={ctx.isPanelCollapsed(id) ? "" : undefined}
      style={buildPanelStyleText(size(), merged.style)}
      class={[cn("relative min-h-0 min-w-0 overflow-hidden", merged.class)]}
    >
      {merged.children}
    </div>
  );
}
