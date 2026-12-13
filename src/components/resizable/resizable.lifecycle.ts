import { constraintBounds } from "./resizable.constraints";
import type { PanelRegistry } from "./resizable.registry";
import { distributeInitialSizes } from "./resizable.resize";
import type { PanelSizes } from "./resizable.sizes";
import type { ResizableLayout, ResizablePanelMeta } from "./resizable.types";
import { normalizeSizes } from "./resizable.utils";

interface PanelLifecycleContext {
  /** 按 DOM 顺序排列的面板 */
  metas: () => ResizablePanelMeta[];
  registry: PanelRegistry;
  sizes: PanelSizes;
  /** 读取已持久化的布局 */
  readSaved: () => ResizableLayout | undefined;
  /** props 上传入的初始布局 */
  defaultLayout: () => ResizableLayout | undefined;
  /** 通知 + 持久化；可传入刚算出的布局，避免 staged store 读到旧值 */
  commit: (layout?: ResizableLayout) => void;
  /** 注册表发生变化（挂载/卸载）时的通知，用于让消费方重算 */
  onRegistryChange: () => void;
}

interface PanelLifecycle {
  /** 注册面板并返回注销函数；首个面板挂载会在微任务里做一次初始化 */
  registerPanel: (meta: ResizablePanelMeta) => () => void;
  /** 首次布局：分配初始尺寸并归一化（SSR 与空列表下不动作） */
  initialize: () => void;
  /** 是否已经初始化过 */
  isInitialized: () => boolean;
  /** 组件卸载：阻止未执行的微任务再写状态 */
  dispose: () => void;
}

/**
 * 面板的生命周期：注册、首帧初始化、以及"初始化之后动态新增面板"的尺寸分配。
 *
 * 单一职责：决定"什么时候算初始布局""新面板该拿多少"。初始分配委托
 * `resizable.resize.distributeInitialSizes`，写入委托 `PanelSizes`。
 *
 * 为什么初始化要延后到微任务：面板是逐个挂载的，第一个面板挂载时后面几个还没注册，
 * 若立刻算布局就会给第一个面板 100%，等其余面板挂载后再推翻重排，用户会看到跳动。
 */
export function createPanelLifecycle(
  ctx: PanelLifecycleContext,
): PanelLifecycle {
  let initialized = false;
  let disposed = false;
  let initializeScheduled = false;

  const bounds = () => constraintBounds(ctx.metas());

  const buildInitial = (): number[] => {
    const list = ctx.metas();
    const saved = ctx.readSaved() ?? ctx.defaultLayout();
    return distributeInitialSizes(
      list.map((meta) => meta.id),
      saved,
      list.map((meta) => meta.defaultSize),
    );
  };

  const initialize = () => {
    if (initialized || disposed) return;
    // SSR 不计算布局：首屏由 Panel 的 defaultSize fallback 撑起，客户端再归一化
    if (typeof window === "undefined") return;
    if (ctx.metas().length === 0) return;

    initialized = true;
    const values = normalizeSizes(buildInitial(), bounds());
    ctx.sizes.applyAll(values, false);
    // store 写入是 staged 的；把刚算出的值直接交给 commit，避免快照读到全 0。
    const layout: ResizableLayout = {};
    ctx.metas().forEach((meta, index) => {
      layout[meta.id] = values[index]!;
    });
    ctx.commit(layout);
  };

  const scheduleInitialize = () => {
    if (typeof window === "undefined" || initializeScheduled) return;
    initializeScheduled = true;
    queueMicrotask(() => {
      initializeScheduled = false;
      if (!disposed && !initialized) initialize();
    });
  };

  /** 初始化之后新增的面板：给它默认尺寸，并把其它面板等比压回 100 */
  const adoptNewPanel = (meta: ResizablePanelMeta) => {
    const list = ctx.metas();
    const raw = list.map((item) =>
      item.id === meta.id
        ? (item.defaultSize ?? 100 / list.length)
        : ctx.sizes.sizeOf(item.id),
    );
    ctx.sizes.applyAll(normalizeSizes(raw, bounds()));
    ctx.commit();
  };

  return {
    initialize,
    isInitialized: () => initialized,
    dispose() {
      disposed = true;
    },
    registerPanel(meta) {
      if (disposed) return () => {};
      ctx.registry.add(meta);
      ctx.onRegistryChange();

      if (!initialized) {
        scheduleInitialize();
      } else if (ctx.sizes.store[meta.id] === undefined) {
        adoptNewPanel(meta);
      }

      return () => {
        ctx.registry.remove(meta);
        ctx.onRegistryChange();
        ctx.sizes.remove(meta.id);
        // 卸载一个面板后把剩余尺寸重新归一化到 100%，否则 flex-grow 总和
        // 小于 100，容器尾部会留下空白。
        const remaining = ctx.registry
          .ordered()
          .map((item) => ctx.sizes.sizeOf(item.id));
        if (initialized && remaining.length > 0) {
          ctx.sizes.applyAll(normalizeSizes(remaining, bounds()));
          ctx.commit();
        }
      };
    },
  };
}
