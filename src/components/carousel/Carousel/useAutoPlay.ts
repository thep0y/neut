import { onSettled } from "solid-js";

/**
 * 自动播放。
 *
 * enabled / interval 是挂载期配置（与 Solid 1 行为一致，只读一次），
 * 调用方用 untrack 读取 props 传入；定时器在首个 settle 后启动，
 * 并在组件销毁时清理。
 */
export const useAutoPlay = (
  enabled: boolean,
  interval: number,
  scrollNext: () => void,
) => {
  if (!enabled) return;

  onSettled(() => {
    const timer = setInterval(scrollNext, interval);
    return () => clearInterval(timer);
  });
};
