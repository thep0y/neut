import type { ImageConfig } from "./Image.types";

/**
 * 判断是否跳过图片优化服务。
 *
 * 三种情况必须跳过：
 * - `data:` / `blob:` URL（无法被服务端处理）
 * - 配置里全局 `unoptimized`
 * - SVG 且未显式允许（走优化服务会被代理，反而出问题）
 */
export function computeUnoptimized(
  local: { unoptimized?: boolean },
  config: ImageConfig,
  src: string,
): boolean {
  if (local.unoptimized) return true;
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) return true;
  if (config.unoptimized) return true;
  if (!config.dangerouslyAllowSVG && src.split("?", 1)[0].endsWith(".svg")) {
    return true;
  }
  return false;
}

/**
 * 是否给 `<img>` 加 `loading="lazy"`。
 * `priority` / `preload` 表示"首屏关键图"，必须立即加载；
 * `data:` / `blob:` 不占网络请求，也不需要 lazy。
 */
export function computeIsLazy(
  local: { priority?: boolean; preload?: boolean; loading?: string },
  src: string,
): boolean {
  if (local.priority || local.preload) return false;
  if (local.loading === "eager") return false;
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) return false;
  return true;
}
