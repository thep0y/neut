/**
 * ImagePreload.tsx
 * 单一职责：仅负责向 <head> 注入 <link rel="preload"> 标签，
 * 以提升 LCP 图片的加载优先级。不包含任何 <img> 渲染逻辑。
 */

import { type Component, createMemo, Show } from "solid-js";
import { Portal } from "@solidjs/web";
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

const ImagePreload: Component<ImagePreloadProps> = (props) => {
  const head = getImagePreloadHead();
  if (!head) return null;

  // 在 memo / JSX 里读 props，而不是在组件体里裸读：组件体不是追踪域，
  // 裸读会触发 STRICT_READ_UNTRACKED；放进 memo 后 src 变化也能重算 key，
  // head 里不会残留旧图的 preload。
  const attrs = () => props.imgAttributes;

  // 唯一 key 避免重复插入相同的 preload
  const linkKey = createMemo(() => {
    const a = attrs();
    return `__img-preload-${a.src}-${a.srcSet ?? ""}-${a.sizes ?? ""}`;
  });

  // 若已存在相同 key 的 link，则跳过（SSR hydrate 场景）
  const alreadyInjected = createMemo(() =>
    head.querySelector(`link[data-img-key="${linkKey()}"]`),
  );

  return (
    <Show when={!alreadyInjected()}>
      <Portal mount={head}>
        <link
          rel="preload"
          as="image"
          data-img-key={linkKey()}
          // 当存在 srcset 时不设置 href，遵从 spec
          href={attrs().srcSet ? undefined : attrs().src}
          imagesrcset={attrs().srcSet}
          imagesizes={attrs().sizes}
          crossorigin={attrs().crossorigin}
          referrerpolicy={attrs().referrerpolicy}
          fetchpriority={attrs().fetchpriority}
        />
      </Portal>
    </Show>
  );
};

export default ImagePreload;
