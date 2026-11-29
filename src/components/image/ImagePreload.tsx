/**
 * ImagePreload.tsx
 * 单一职责：仅负责向 <head> 注入 <link rel="preload"> 标签，
 * 以提升 LCP 图片的加载优先级。不包含任何 <img> 渲染逻辑。
 */

import { type Component, createEffect } from "solid-js";
import type { ImgProps } from "./Image.types";

// ─── Props ────────────────────────────────────────────────────────────────────

export interface ImagePreloadProps {
  imgAttributes: Pick<
    ImgProps,
    | "src"
    | "srcSet"
    | "sizes"
    | "crossorigin"
    | "referrerpolicy"
    | "fetchpriority"
  >;
}

// ─── 组件 ─────────────────────────────────────────────────────────────────────

/**
 * 通过 SolidJS <Portal> 将 <link> 插入 document.head。
 *
 * 注意：
 * - 故意省略 href（当 imagesrcset 存在时），以避免不支持 srcset 的浏览器
 *   加载错误尺寸的图片。详见 HTML spec §attr-link-imagesrcset。
 * - SolidJS SSR 环境直接降级为不渲染：服务端没有 document.head，
 *   Portal 的 mount 属性会在组件函数体里同步求值，不能只守卫 querySelector。
 */
export function getImagePreloadHead(): HTMLHeadElement | undefined {
  return typeof document === "undefined" ? undefined : document.head;
}

function linkKey(attrs: ImagePreloadProps["imgAttributes"]): string {
  return `__img-preload-${attrs.src}-${attrs.srcSet ?? ""}-${attrs.sizes ?? ""}`;
}

function findLink(
  head: HTMLHeadElement,
  key: string,
): HTMLLinkElement | undefined {
  // data-img-key 可能包含引号/空格，不能拼进选择器；按属性精确比对。
  return Array.from(
    head.querySelectorAll<HTMLLinkElement>("link[data-img-key]"),
  ).find((link) => link.dataset.imgKey === key);
}

function syncLink(
  head: HTMLHeadElement,
  attrs: ImagePreloadProps["imgAttributes"],
): HTMLLinkElement {
  const key = linkKey(attrs);
  const existing = findLink(head, key);
  if (existing) return existing;

  const link = document.createElement("link");
  link.setAttribute("rel", "preload");
  link.setAttribute("as", "image");
  link.dataset.imgKey = key;
  // 有 srcset 时不写 href，遵从 HTML spec §attr-link-imagesrcset。
  if (attrs.srcSet) {
    link.setAttribute("imagesrcset", attrs.srcSet);
    if (attrs.sizes) link.setAttribute("imagesizes", attrs.sizes);
  } else {
    link.href = attrs.src;
  }
  if (attrs.crossorigin) {
    link.setAttribute("crossorigin", String(attrs.crossorigin));
  }
  if (attrs.referrerpolicy) {
    link.setAttribute("referrerpolicy", attrs.referrerpolicy);
  }
  if (attrs.fetchpriority) {
    link.setAttribute("fetchpriority", attrs.fetchpriority);
  }
  head.appendChild(link);
  return link;
}

const ImagePreload: Component<ImagePreloadProps> = (props) => {
  const head = getImagePreloadHead();
  if (!head) return null;

  // 用 effect 而不是 Portal：src/srcSet 变化时先移除旧 link 再注入新 link，
  // 不会在 head 里残留上一张图的 preload。effect 只在客户端运行。
  createEffect(
    () => props.imgAttributes,
    (attrs) => {
      const existed = findLink(head, linkKey(attrs)) !== undefined;
      const link = syncLink(head, attrs);
      // 已存在的 link（另一实例/SSR hydrate）不归本实例清理。
      if (existed) return;
      return () => link.remove();
    },
  );

  return null;
};

export default ImagePreload;
