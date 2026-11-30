import { getSide } from "../core/placement";
import type { Boundary, Middleware } from "../types";
import { getViewportBoundary } from "../utils/dom";

export interface ShiftOptions {
  /** 距边界的最小间距，默认 0 */
  padding?: number;
  /** 自定义边界矩形，默认使用视口 */
  boundary?: Boundary;
  /**
   * 是否限制**主轴**方向，默认 true。
   * 主轴 = placement 的摆放轴：top/bottom 是 y，left/right 是 x。
   * （与 floating-ui 语义一致，按 placement 推导，而不是固定 y。）
   */
  mainAxis?: boolean;
  /** 是否限制交叉轴方向（主轴的另一轴），默认 true */
  crossAxis?: boolean;
  /**
   * 自定义平移限制器：拿到本次平移量（x/y = 相对原坐标的增量），
   * 可以返回更小的增量来限制平移幅度（例如只允许半宽）。
   */
  limiter?: Middleware;
}

/** 沿边界钳制一个区间：[min, max]；浮层比边界还大时贴住 min */
function clampAxis(
  value: number,
  boundaryStart: number,
  boundarySize: number,
  size: number,
): number {
  const min = boundaryStart;
  const max = boundaryStart + boundarySize - size;
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** 平移 floating 元素，使其尽量停留在边界（默认视口）内，不做 placement 翻转 */
export function shift(options: ShiftOptions = {}): Middleware {
  return {
    name: "shift",
    fn(state) {
      const { x, y, rects, strategy, placement } = state;
      const { padding = 0, mainAxis = true, crossAxis = true } = options;
      const boundary =
        options.boundary ?? getViewportBoundary(strategy, padding);

      // top/bottom 的主轴是 y，left/right 的主轴是 x
      const side = getSide(placement);
      const vertical = side === "top" || side === "bottom";
      const limitX = vertical ? crossAxis : mainAxis;
      const limitY = vertical ? mainAxis : crossAxis;

      const nextX = limitX
        ? clampAxis(x, boundary.x, boundary.width, rects.floating.width)
        : x;
      const nextY = limitY
        ? clampAxis(y, boundary.y, boundary.height, rects.floating.height)
        : y;

      let deltaX = nextX - x;
      let deltaY = nextY - y;

      if (options.limiter) {
        const limited = options.limiter.fn({ ...state, x: deltaX, y: deltaY });
        if (limited.x !== undefined) deltaX = limited.x;
        if (limited.y !== undefined) deltaY = limited.y;
      }

      return {
        x: x + deltaX,
        y: y + deltaY,
        data: { x: deltaX, y: deltaY },
      };
    },
  };
}
