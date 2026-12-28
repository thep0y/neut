import { untrack } from "solid-js";
import type { ResizablePanelGroupContextValue } from "../resizable.context";
import type {
  ResizablePanelHandle,
  ResizablePanelMeta,
  ResizableSize,
} from "../resizable.types";
import { parseSize } from "../resizable.utils";

/** 面板自己的配置（由 merge 合并默认值后得到；defaultSize 注册时取一次快照，其余保持响应式读取） */
export interface ResizablePanelLocal {
  defaultSize?: ResizableSize;
  minSize: ResizableSize;
  maxSize: ResizableSize;
  collapsible: boolean;
  collapsedSize: ResizableSize;
  onResize?: (size: number) => void;
  onCollapse?: () => void;
  onExpand?: () => void;
  panelRef?: (handle: ResizablePanelHandle | undefined) => void;
}

interface UseResizablePanelOptions {
  ctx: ResizablePanelGroupContextValue;
  id: string;
  local: ResizablePanelLocal;
}

/**
 * 面板的"注册与尺寸"逻辑：把 props 里的约束摊成引擎需要的 `ResizablePanelMeta`，
 * 在 ref 回调里注册/注销，并把命令式句柄交给 `panelRef`。
 *
 * 渲染层因此只需要消费 `size()` 与 `ref={register}`，
 * 不再关心 meta 的形状、注册时机与句柄方法。
 */
export function useResizablePanel(options: UseResizablePanelOptions) {
  const { ctx, id, local } = options;

  // 引擎初始化前统一使用等权 fallback（例如 SSR 首屏）：不能拿 defaultSize
  // 的百分比与未指定面板的权重 1 直接混用，否则 50% 与“未指定”会变成 50:1。
  // 初始化后 store 里就是归一化到 100 的百分比。
  const fallbackSize = 1;

  const size = () => ctx.sizes()[id] ?? fallbackSize;

  const buildMeta = (element: HTMLElement): ResizablePanelMeta => ({
    id,
    element,
    minSize: () => parseSize(local.minSize, 0),
    maxSize: () => parseSize(local.maxSize, 100),
    collapsible: () => local.collapsible,
    collapsedSize: () => parseSize(local.collapsedSize, 0),
    // defaultSize 只在注册 meta 时读一次：buildMeta 由 createRefEffect 在 effect apply
    // 阶段调用（未跟踪作用域），直接读响应式 props 会触发 STRICT_READ_UNTRACKED。
    // 初始尺寸在面板生命周期内固定，父级后续改 default 不覆盖本地布局，用 untrack 声明快照。
    defaultSize: untrack(() =>
      local.defaultSize === undefined
        ? undefined
        : parseSize(local.defaultSize, 0),
    ),
    onResize: (value) => local.onResize?.(value),
    onCollapse: () => local.onCollapse?.(),
    onExpand: () => local.onExpand?.(),
  });

  const handle: ResizablePanelHandle = {
    collapse: () => ctx.collapsePanel(id),
    expand: () => ctx.expandPanel(id),
    resize: (value) => ctx.setPanelSize(id, value),
    getSize: () => ctx.getPanelSize(id),
    isCollapsed: () => ctx.isPanelCollapsed(id),
    isExpanded: () => !ctx.isPanelCollapsed(id),
  };

  /** 供 `ref` 使用：注册 meta、暴露句柄，卸载时按相反顺序回收 */
  const register = (element: HTMLElement) => {
    const unregister = ctx.registerPanel(buildMeta(element));
    local.panelRef?.(handle);
    return () => {
      unregister();
      local.panelRef?.(undefined);
    };
  };

  return { size, register };
}
