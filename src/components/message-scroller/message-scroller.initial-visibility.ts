import type { Accessor } from "solid-js";

export interface InitialVisibilityOptions {
  viewport: Accessor<HTMLElement | undefined>;
  onVisible: () => void;
}

export interface InitialVisibility {
  /** 首屏在视口外时返回 true，并延迟到元素进入附近再测量 */
  deferIfOffscreen: () => boolean;
  dispose: () => void;
}

/**
 * 首屏在视口外时先不测量：等滚动到附近再应用初始定位，避免整页组件同时排版。
 *
 * 只有第一次非空渲染会走这里；observer 触发后自行断开。
 */
export function createInitialVisibility(
  options: InitialVisibilityOptions,
): InitialVisibility {
  let observer: IntersectionObserver | null = null;

  const deferIfOffscreen = () => {
    const viewport = options.viewport();
    if (!viewport || viewport.clientHeight <= 0) return false;
    if (typeof IntersectionObserver === "undefined") return false;
    const rect = viewport.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < window.innerHeight) return false;
    if (observer) return true;

    observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer?.disconnect();
      observer = null;
      options.onVisible();
    });
    observer.observe(viewport);
    return true;
  };

  return {
    deferIfOffscreen,
    dispose() {
      observer?.disconnect();
      observer = null;
    },
  };
}
