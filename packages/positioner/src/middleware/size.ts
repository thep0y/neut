import { getSide } from "../core/placement";
import type { Boundary, Middleware, MiddlewareState } from "../types";
import { getViewportBoundary } from "../utils/dom";

export interface SizeAvailableSpace {
  availableWidth: number;
  availableHeight: number;
}

export interface SizeOptions {
  padding?: number;
  boundary?: Boundary;
  /** 拿到可用空间后自行处理，比如设置 floating 的 maxHeight */
  apply?: (space: SizeAvailableSpace, state: MiddlewareState) => void;
}

/**
 * 计算 floating 在当前边界内的可用宽高，交给 apply 回调去应用（如设置 max-height 实现滚动）。
 *
 * 可用空间必须按**实际摆放的一侧**计算：flip 到 top 时可用高度是
 * 「浮层底边到边界上沿」，flip 到 left 时可用宽度是「浮层右边到边界左沿」。
 * 早期实现一律按「左上角到边界右下角」算，top/left 方向会把可用空间
 * 算成整个视口，max-height 过大导致面板溢出。
 */
export function size(options: SizeOptions = {}): Middleware {
  return {
    name: "size",
    fn(state) {
      const { x, y, strategy } = state;
      const { padding = 0 } = options;
      const boundary =
        options.boundary ?? getViewportBoundary(strategy, padding);

      const side = getSide(state.placement);
      const floating = state.rects.floating;

      const availableWidth =
        side === "left"
          ? x + floating.width - boundary.x
          : boundary.x + boundary.width - x;
      const availableHeight =
        side === "top"
          ? y + floating.height - boundary.y
          : boundary.y + boundary.height - y;

      // apply 可能同步改 floating 尺寸（max-height 等）。只应用一次；如果尺寸
      // 真的变了，返回 reset 让整轮 middleware 用新 rect 重新计算，否则后续
      // middleware 会继续使用这一轮开始时的旧 rect。
      const alreadyApplied = state.middlewareData.size !== undefined;
      if (!alreadyApplied) {
        options.apply?.({ availableWidth, availableHeight }, state);
      }

      // 测试替身可能没有 getBoundingClientRect；没有测量能力时无法判断尺寸变化。
      const measure = state.elements.floating.getBoundingClientRect;
      const changed =
        !alreadyApplied &&
        typeof measure === "function" &&
        (() => {
          const after = measure.call(state.elements.floating);
          return (
            after.width !== floating.width || after.height !== floating.height
          );
        })();

      return {
        data: { availableWidth, availableHeight },
        ...(changed ? { reset: true } : {}),
      };
    },
  };
}
