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

      // 同一个 observer 监听 viewport、track 与首个子项：track 宽度通常等于
      // viewport，首项自身换列宽（如 basis-1/2 → basis-full）时只有观察它才能重测。
      const ro = new ResizeObserver(measure);
      ro.observe(viewport);
      ro.observe(track);
      let observedItem = track.firstElementChild as HTMLElement | null;
      if (observedItem) ro.observe(observedItem);
      measure();

      const mutation = new MutationObserver(() => {
        const nextItem = track.firstElementChild as HTMLElement | null;
        if (nextItem !== observedItem) {
          if (observedItem) ro.unobserve(observedItem);
          observedItem = nextItem;
          if (observedItem) ro.observe(observedItem);
        }
        measure();
      });
      mutation.observe(track, { childList: true });
      return () => {
        mutation.disconnect();
        ro.disconnect();
      };
    },
  );
}
