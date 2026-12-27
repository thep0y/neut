/**
 * ImagePreload.tsx
 * 单一职责：仅负责向 <head> 注入 <link rel="preload"> 标签，
 * 以提升 LCP 图片的加载优先级。不包含任何 <img> 渲染逻辑。
 */

import { type Component, createEffect, createMemo, untrack } from "solid-js";
import { useHead } from "@solidjs/web";
import type { ImgProps } from "./Image.types";

// ─── Props ────────────────────────────────────────────────────────────────────

interface ImagePreloadProps {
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
  const fields = [
    attrs.src,
    attrs.srcSet ?? "",
    attrs.sizes ?? "",
    attrs.crossorigin ?? "",
    attrs.referrerpolicy ?? "",
    attrs.fetchpriority ?? "",
  ];
  return `__img-preload-${fields.map((value) => encodeURIComponent(value)).join("|")}`;
}

/**
 * link 的属性只维护一份：客户端命令式插入与 SSR useHead 都从这里取，
 * 避免两套实现漂移。有 srcset 时不写 href（HTML spec §attr-link-imagesrcset）。
 */
function preloadAttrs(
  attrs: ImagePreloadProps["imgAttributes"],
): Record<string, string> {
  const result: Record<string, string> = {
    rel: "preload",
    as: "image",
    "data-img-key": linkKey(attrs),
  };
  if (attrs.srcSet) {
    result.imagesrcset = attrs.srcSet;
    if (attrs.sizes) result.imagesizes = attrs.sizes;
  } else if (attrs.src) {
    result.href = attrs.src;
  }
  if (attrs.crossorigin) result.crossorigin = String(attrs.crossorigin);
  if (attrs.referrerpolicy) result.referrerpolicy = attrs.referrerpolicy;
  if (attrs.fetchpriority) result.fetchpriority = attrs.fetchpriority;
  return result;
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

function createLink(
  head: HTMLHeadElement,
  attrs: ImagePreloadProps["imgAttributes"],
): HTMLLinkElement {
  const link = document.createElement("link");
  for (const [name, value] of Object.entries(preloadAttrs(attrs))) {
    link.setAttribute(name, value);
  }
  head.appendChild(link);
  return link;
}

// 客户端创建的 preload link 记录引用计数；多个同 key 的 Image 共用一份，
// SSR/外部已存在的 link 不在表中，不归任何客户端实例清理。
const ownedPreloadLinks = new WeakMap<HTMLLinkElement, number>();

function releasePreloadLink(link: HTMLLinkElement): void {
  const owners = ownedPreloadLinks.get(link)!;
  if (owners > 1) {
    ownedPreloadLinks.set(link, owners - 1);
    return;
  }
  ownedPreloadLinks.delete(link);
  link.remove();
}

function acquirePreloadLink(
  head: HTMLHeadElement,
  attrs: ImagePreloadProps["imgAttributes"],
): { release: () => void } {
  const existing = findLink(head, linkKey(attrs));
  if (existing) {
    const owners = ownedPreloadLinks.get(existing);
    if (owners !== undefined) {
      ownedPreloadLinks.set(existing, owners + 1);
      return { release: () => releasePreloadLink(existing) };
    }
    return { release: () => {} };
  }
  const link = createLink(head, attrs);
  ownedPreloadLinks.set(link, 1);
  return { release: () => releasePreloadLink(link) };
}

const ImagePreload: Component<ImagePreloadProps> = (props) => {
  // 服务端没有 document.head：走 @solidjs/web 的 useHead，让 SSR 输出
  // 真正带上 preload link（此前 SSR 直接 return null，priority 静默失效）。
  if (typeof document === "undefined") {
    // SSR 单次渲染，不需要响应式 getter；key 直接算成字符串。
    useHead({
      tag: "link",
      key: linkKey(props.imgAttributes),
      props: preloadAttrs(props.imgAttributes),
    });
    return null;
  }

  const head = document.head;

  // Image 在 blur/alt 状态翻转时会新建 imgAttributes 对象，但 src/srcSet 未变。
  // 用稳定签名做 effect 依赖，避免加载态每翻一次就拆/建 preload link。
  const preloadSignature = createMemo(() => {
    const attrs = props.imgAttributes;
    return [
      attrs.src,
      attrs.srcSet ?? "",
      attrs.sizes ?? "",
      attrs.crossorigin ?? "",
      attrs.referrerpolicy ?? "",
      attrs.fetchpriority ?? "",
    ].join("\u0000");
  });

  // 客户端仍然用 effect 管理 link：src/srcSet 变化时先移除旧 link 再注入新 link。
  // SSR 已输出的 link 带 data-img-key，这里按 key 认领，不会重复插入。
  createEffect(preloadSignature, () => {
    const attrs = untrack(() => props.imgAttributes);
    return acquirePreloadLink(head, attrs).release;
  });

  return null;
};

export default ImagePreload;
