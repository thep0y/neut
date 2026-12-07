export type Side = "top" | "right" | "bottom" | "left";
export type Alignment = "start" | "end";
export type AlignedPlacement = `${Side}-${Alignment}`;
export type Placement = Side | AlignedPlacement;
export type Strategy = "absolute" | "fixed";
export type Axis = "x" | "y";

export interface Coords {
  x: number;
  y: number;
}

export interface Rect extends Coords {
  width: number;
  height: number;
}

export interface ElementRects {
  reference: Rect;
  floating: Rect;
}

export interface Elements {
  reference: ReferenceElement;
  floating: HTMLElement;
}

/**
 * 虚拟参照元素：用于锚定到一个不存在真实 DOM 节点的位置，
 * 最典型的场景就是右键菜单——锚点是鼠标点击的那个像素坐标，不是某个元素。
 * 只要实现 getBoundingClientRect() 就能像真实 HTMLElement 一样参与定位计算。
 */
export interface VirtualElement {
  getBoundingClientRect(): Rect;
  /**
   * 可选：关联一个真实 DOM 节点，autoUpdate 会用它去查找可滚动祖先容器
   * （虚拟元素本身没有父节点链，无法直接判断哪些祖先滚动会影响这个点的位置）。
   */
  contextElement?: Element;
}

export type ReferenceElement = Element | VirtualElement;

/**
 * 中间件之间的共享数据。键由各中间件自行约定，值不做全局形状假设，
 * 读取方按需收窄（`middlewareData.flip?.flipped` 这类访问由消费方断言）。
 */
export interface MiddlewareData {
  /** flip：是否已经翻转过（避免来回震荡） */
  flip?: { flipped?: boolean };
  /** hide：锚点被裁剪/浮层逃逸 */
  hide?: { referenceHidden?: boolean; escaped?: boolean };
  /** size：可用空间 */
  size?: { availableWidth: number; availableHeight: number };
  /** 组件侧自定义的"与 trigger 等宽"测量结果 */
  arrow?: { x?: number; y?: number; side?: Side };
  matchWidth?: { width?: number };
  /** Select 的"选中项对齐"测量结果 */
  itemAlign?: { panelHeight?: number };
  /** offset：本次生效的偏移量（供 flip 等后续中间件复用） */
  offset?: { mainAxis: number; crossAxis: number };
  /** 其余中间件可自行扩展；消费方需要显式收窄 */
  [key: string]: unknown;
}

/** 传给每个 middleware 的当前计算状态 */
export interface MiddlewareState extends Coords {
  initialPlacement: Placement;
  placement: Placement;
  strategy: Strategy;
  rects: ElementRects;
  elements: Elements;
  middlewareData: MiddlewareData;
}

export interface MiddlewareReturn extends Partial<Coords> {
  data?: unknown;
  /**
   * 若返回该字段，表示需要用新的 placement 重新计算一轮，
   * 主循环会用新 placement 重跑一次（用于 flip 等场景）。
   */
  reset?: boolean | { placement?: Placement };
}

export interface Middleware {
  name: string;
  fn(state: MiddlewareState): MiddlewareReturn;
}

export interface ComputePositionConfig {
  placement?: Placement;
  strategy?: Strategy;
  middleware?: Middleware[];
}

export interface ComputePositionReturn extends Coords {
  placement: Placement;
  strategy: Strategy;
  middlewareData: MiddlewareData;
  /** 本次计算测量到的 reference/floating 矩形 */
  rects: ElementRects;
}

export interface Boundary extends Rect {}
