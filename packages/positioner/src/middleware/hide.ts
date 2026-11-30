import type { Boundary, Middleware, VirtualElement } from "../types";
import {
  getClippingRect,
  getRectRelativeTo,
  getViewportBoundary,
} from "../utils/dom";

export interface HideOptions {
  padding?: number;
  boundary?: Boundary;
  /**
   * 'referenceHidden'：reference 元素被自身滚动容器完全裁掉（比如滚出了可滚动的父级）
   * 'escaped'：floating 元素虽然还在视口内，但已经完全脱离了 reference 所在的边界
   *（比如 reference 在一个卡片里被横向滚动挡住了一半，虽然 floating 还能摆在视口里，
   *  但已经不该再显示，否则看起来像是"飘"在别的内容上）
   * 默认只做 referenceHidden 检测，这是最常见也最需要的场景。
   */
  strategy?: "referenceHidden" | "escaped";
}

export interface HideData {
  referenceHidden?: boolean;
  escaped?: boolean;
}

/**
 * 不改变坐标，只产出"是否应该隐藏浮层"的判断数据，交给上层组件决定要不要渲染。
 * 用法：在业务组件里读 `middlewareData().hide?.referenceHidden`，为 true 时关闭浮层。
 */
export function hide(options: HideOptions = {}): Middleware {
  return {
    name: "hide",
    fn(state) {
      const { x, y, rects, strategy: positionStrategy, elements } = state;
      const { padding = 0, strategy = "referenceHidden" } = options;
      const boundary =
        options.boundary ?? getViewportBoundary(positionStrategy, padding);

      const data: HideData = {};

      if (strategy === "referenceHidden") {
        // 视觉边界 = 视口边界 ∩ 所有裁剪祖先。只看视口会把「在滚动容器里
        // 已被裁掉、但坐标仍在视口内」的 trigger 当成可见，浮层就会悬空。
        const referenceElement =
          elements.reference instanceof Element
            ? elements.reference
            : (elements.reference as VirtualElement | undefined)
                ?.contextElement;
        const clippingRect = getClippingRect(
          referenceElement,
          boundary,
          positionStrategy,
        );
        const refRect = getRectRelativeTo(elements.reference, positionStrategy);
        const referenceHidden =
          refRect.x + refRect.width <= clippingRect.x ||
          refRect.y + refRect.height <= clippingRect.y ||
          refRect.x >= clippingRect.x + clippingRect.width ||
          refRect.y >= clippingRect.y + clippingRect.height;
        data.referenceHidden = referenceHidden;
      }

      if (strategy === "escaped") {
        const escaped =
          x + rects.floating.width <= boundary.x ||
          y + rects.floating.height <= boundary.y ||
          x >= boundary.x + boundary.width ||
          y >= boundary.y + boundary.height;
        data.escaped = escaped;
      }

      return { data };
    },
  };
}
