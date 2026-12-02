import { type Accessor, createEffect } from "solid-js";
import type { Orientation } from "../Carousel/Carousel.types";

export function useItemSizeMeasure(
  getViewport: () => HTMLElement | undefined,
  getTrack: () => HTMLElement | undefined,
  orientation: Accessor<Orientation>,
  setItemSize: (size: number) => void,
  setViewportSize: (size: number) => void,
) {
  // 用 effect 而不是 onSettled：orientation 是响应式的，运行时切换后要
  // 重新测量并按新轴重新 observe（onSettled 只跑一次，会一直用旧轴）。
  createEffect(
    () => ({
      axis: orientation(),
      viewport: getViewport(),
      track: getTrack(),
    }),
    ({ axis, viewport, track }) => {
      if (!viewport || !track) return;

      const measure = () => {
        const firstItem = track.firstElementChild as HTMLElement | null;
        if (firstItem) {
          setItemSize(
            axis === "horizontal"
              ? firstItem.offsetWidth
              : firstItem.offsetHeight,
          );
        }
        setViewportSize(
          axis === "horizontal" ? viewport.offsetWidth : viewport.offsetHeight,
        );
      };

      measure();

      // 同一个 observer 同时监听两个元素，回调合并触发
      const ro = new ResizeObserver(measure);
      ro.observe(viewport);
      ro.observe(track);
      return () => ro.disconnect();
    },
  );
}
