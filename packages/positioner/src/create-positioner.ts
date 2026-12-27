import {
  createEffect,
  createMemo,
  createSignal,
  untrack,
  type Accessor,
} from "solid-js";
import type {
  ElementRects,
  Middleware,
  MiddlewareData,
  Placement,
  ReferenceElement,
  Strategy,
} from "./types";
import { computePosition } from "./core/compute-position";
import {
  autoUpdate as attachAutoUpdate,
  type AutoUpdateOptions,
} from "./auto-update";

type MaybeAccessor<T> = T | Accessor<T>;

function unwrap<T>(value: MaybeAccessor<T> | undefined, fallback: T): T {
  if (value === undefined) return fallback;
  return typeof value === "function" ? (value as Accessor<T>)() : value;
}

export interface CreatePositionerOptions {
  /** 期望的初始/首选摆放位置，默认 'bottom' */
  placement?: MaybeAccessor<Placement>;
  /** 定位方式：'absolute' 需要 floating 挂在 body 下且无非 static 定位祖先；不确定就用 'fixed' */
  strategy?: MaybeAccessor<Strategy>;
  /** middleware 数组，顺序执行，如 [offset(8), flip(), shift({padding: 8})] */
  middleware?: MaybeAccessor<Middleware[]>;
  /**
   * 是否在滚动/尺寸变化时自动重新计算，默认 true；也可传细粒度配置。
   * 传 accessor 时订阅会随值变化挂载/解绑（浮层关闭时停掉祖先监听）。
   */
  autoUpdate?: MaybeAccessor<boolean | AutoUpdateOptions>;
}

export interface Positioner {
  /** floating 元素相对定位坐标系的 x（细粒度信号，只在数值变化时更新） */
  x: Accessor<number>;
  /** floating 元素相对定位坐标系的 y（细粒度信号，只在数值变化时更新） */
  y: Accessor<number>;
  /** 经过 middleware（如 flip）调整后的最终 placement */
  placement: Accessor<Placement>;
  /** 实际生效的定位策略 */
  strategy: Accessor<Strategy>;
  /** 各 middleware 产出的附加数据，例如 arrow 的偏移量 */
  middlewareData: Accessor<MiddlewareData>;
  /** 是否已完成至少一次定位计算，可用于首次渲染前隐藏 floating 元素避免闪烁 */
  isPositioned: Accessor<boolean>;
  /** hide 中间件：reference 是否被裁剪；比 middlewareData() 粒度更细 */
  referenceHidden: Accessor<boolean>;
  /** hide 中间件：floating 是否逃逸出边界 */
  escaped: Accessor<boolean>;
  /** matchWidth 中间件测量出的宽度 */
  matchWidth: Accessor<number | undefined>;
  /** arrow 中间件算出的箭头偏移（x/y + side） */
  arrow: Accessor<MiddlewareData["arrow"]>;
  /** 最近一次定位测量到的 reference/floating 矩形，供箭头等部件免于再读 gBCR */
  rects: Accessor<ElementRects | undefined>;
  /** Select 选中项对齐的 panelHeight */
  itemAlignPanelHeight: Accessor<number | undefined>;
  /**
   * 手动触发一次重新计算。
   *
   * 只能在事件处理器 / effect apply 中调用；不要在组件体或 memo/effect compute
   * 中直接调用（会触发 REACTIVE_WRITE_IN_OWNED_SCOPE）。
   */
  update: () => void;
  /** 可直接展开到 style 上的便捷样式对象 */
  floatingStyles: Accessor<{
    position: Strategy;
    top: string;
    left: string;
    transform: string;
  }>;
}

/**
 * Solid 的细粒度浮窗定位 primitive。
 *
 * 传入 reference / floating 两个元素访问器，返回一组独立的响应式信号
 * （x、y、placement 等分别更新，不会因为其中一个变化而让另一个也重新渲染），
 * 上层组件（tooltip / dropdown / popover）只需订阅自己关心的信号。
 *
 * @example
 * ```tsx
 * const [reference, setReference] = createSignal<HTMLElement>();
 * const [floating, setFloating] = createSignal<HTMLElement>();
 * const pos = createPositioner(reference, floating, {
 *   placement: "bottom-start",
 *   middleware: [offset(8), flip(), shift({ padding: 8 })],
 * });
 *
 * <button ref={setReference}>trigger</button>
 * <Show when={open()}>
 *   <Portal>
 *     <div ref={setFloating} style={pos.floatingStyles()}>内容</div>
 *   </Portal>
 * </Show>
 * ```
 */
export function createPositioner(
  reference: Accessor<ReferenceElement | null | undefined>,
  floating: Accessor<HTMLElement | null | undefined>,
  options: CreatePositionerOptions = {},
): Positioner {
  const [x, setX] = createSignal(0);
  const [y, setY] = createSignal(0);
  // 初始 placement/strategy 只是首帧种子，随后由下面的 effect 计算覆盖；
  // options 若是响应式访问器，在组件体里读会被判为 STRICT_READ_UNTRACKED，
  // 因此这里用 untrack 显式声明“只取一次”。
  const [placement, setPlacement] = createSignal<Placement>(
    untrack(() => unwrap(options.placement, "bottom")),
  );
  // strategy 只是 options 的纯派生：computePosition 不会改写它，
  // 不再维护一份可写信号镜像。
  const strategy = createMemo(() => unwrap(options.strategy, "absolute"));
  const [middlewareData, setMiddlewareData] = createSignal<MiddlewareData>({});
  const [isPositioned, setIsPositioned] = createSignal(false);
  const referenceHidden = createMemo(
    () => !!middlewareData().hide?.referenceHidden,
  );
  const escaped = createMemo(() => !!middlewareData().hide?.escaped);
  const matchWidth = createMemo(() => middlewareData().matchWidth?.width);
  const arrow = createMemo(() => middlewareData().arrow);
  const [rects, setRects] = createSignal<ElementRects>();
  const itemAlignPanelHeight = createMemo(
    () => middlewareData().itemAlign?.panelHeight,
  );

  const update = () =>
    untrack(() => {
      const refEl = reference();
      const floatEl = floating();
      if (!refEl || !floatEl) {
        setIsPositioned(false);
        // 元素卸载后不能保留上一轮的 middlewareData：Tooltip/HoverCard 会把
        // hide.referenceHidden 当作挂载门，残留 true 会让浮层永久无法重新挂载。
        setMiddlewareData({});
        setRects(undefined);
        return;
      }

      const result = computePosition(refEl, floatEl, {
        placement: unwrap(options.placement, "bottom"),
        strategy: unwrap(options.strategy, "absolute"),
        middleware: unwrap(options.middleware, []),
      });

      // 每个 setter 只有在值真正变化时才会触发下游更新（Solid 信号默认行为），
      // 这就是“细粒度”的关键：只订阅 x 的节点不会因为 middlewareData 变化而重跑。
      setX(result.x);
      setY(result.y);
      setPlacement(result.placement);
      setMiddlewareData(result.middlewareData);
      setRects(result.rects);
      setIsPositioned(true);
    });

  // 配置变化只重算，不重挂 autoUpdate；订阅生命周期只跟 reference/floating。
  createEffect(
    () => ({
      refEl: reference(),
      floatEl: floating(),
      placement: unwrap(options.placement, "bottom"),
      strategy: unwrap(options.strategy, "absolute"),
      middleware: unwrap(options.middleware, []),
    }),
    () => {
      // 空元素分支由 update() 统一处理，避免两处重复 reset。
      update();
    },
  );

  createEffect(
    () => ({
      refEl: reference(),
      floatEl: floating(),
      autoUpdate: unwrap(options.autoUpdate, true),
    }),
    ({ refEl, floatEl, autoUpdate }) => {
      if (!refEl || !floatEl || autoUpdate === false) return;
      // autoUpdate 重新启用时（典型是浮层从关闭变为打开）坐标 effect 不会重跑，
      // 这里必须立即重算一次，否则新挂载/重新显示时仍停留在旧坐标，直到下一次
      // scroll/resize 才纠正。
      update();
      return attachAutoUpdate(
        refEl,
        floatEl,
        update,
        typeof autoUpdate === "object" ? autoUpdate : {},
      );
    },
  );

  const floatingStyles = createMemo(() => ({
    position: strategy(),
    top: "0px",
    left: "0px",
    // 用 transform 而非 top/left 赋值，避免触发 layout，性能更好
    transform: `translate(${Math.round(x())}px, ${Math.round(y())}px)`,
  }));

  return {
    x,
    y,
    placement,
    strategy,
    middlewareData,
    isPositioned,
    referenceHidden,
    escaped,
    matchWidth,
    arrow,
    rects,
    itemAlignPanelHeight,
    update,
    floatingStyles,
  };
}
