/**
 * Image.tsx
 * 单一职责：组合层——解析 props、管理 blur/showAltText 状态、
 * 合并配置，然后将职责委托给 ImageElement 和 ImagePreload。
 * 不包含任何加载逻辑或 DOM 操作。
 */

import {
  type Component,
  createEffect,
  createMemo,
  createSignal,
  Show,
} from "solid-js";
import { resolveConfig, useImageConfig } from "./Image.config";
import type {
  ImageProps,
  ImgPropsResult,
  PlaceholderValue,
} from "./Image.types";
import { applyImageLoadState, getImgProps } from "./Image.utils";
import { trackImageForLcp } from "./lib/dev-checks";
import ImageElement from "./ImageElement";
import ImagePreload from "./ImagePreload";

// ─── 组件 ─────────────────────────────────────────────────────────────────────

/**
 * <Image> 组件
 *
 * 与 Next.js Image 功能对等：
 * - 自动 srcSet 生成
 * - blur placeholder 支持
 * - fill 模式
 * - priority preload
 * - 开发环境警告
 */
export const Image: Component<ImageProps> = (props) => {
  const contextConfig = useImageConfig();

  // 合并并预计算配置（memoized via SolidJS 细粒度响应式）
  const config = resolveConfig(contextConfig);

  // ── 本地状态 ──────────────────────────────────────────────────────────────
  const [blurComplete, setBlurComplete] = createSignal(false);
  const [showAltText, setShowAltText] = createSignal(false);

  // 组件保持挂载而 src 切换时，上一张图的加载态不能污染下一张图。
  createEffect(
    () => props.src,
    () => {
      setBlurComplete(false);
      setShowAltText(false);
    },
  );

  // ── 派生属性 ──────────────────────────────────────────────────────────────
  // getImgProps 将 ImageProps 转换为原生 img 可接受的属性集
  // 只在不依赖加载状态的输入变化时重算：dev 校验、loader、LCP 登记都是
  // 副作用，不能因为 blurComplete/showAltText 翻转而重复执行。
  const result = createMemo(
    (): ImgPropsResult =>
      getImgProps(props, {
        imgConf: config,
        blurComplete: false,
        showAltText: false,
        deferDevChecks: true,
      }),
  );

  const imgAttributes = () =>
    applyImageLoadState(result(), {
      blurComplete: blurComplete(),
      showAltText: showAltText(),
    });
  const imgMeta = () => result().meta;

  // dev 校验与 LCP 追踪都是开发期副作用，放到 effect apply，不在 memo compute 里执行。
  // 生产构建里整个分支被静态裁掉，dev-checks 不会进入 fetch/执行路径。
  if (!import.meta.env.PROD) {
    createEffect(
      () => result().meta.runDevChecks,
      (run) => {
        run?.();
      },
    );
    createEffect(
      () => result().meta.lcp,
      (lcp) => {
        if (lcp) trackImageForLcp(lcp);
      },
    );
  }

  return (
    <>
      <ImageElement
        {...imgAttributes()}
        unoptimized={imgMeta().unoptimized}
        placeholder={imgMeta().placeholder as PlaceholderValue}
        fill={imgMeta().fill}
        onLoad={props.onLoad}
        onLoadingComplete={props.onLoadingComplete}
        setBlurComplete={setBlurComplete}
        setShowAltText={setShowAltText}
        sizesInput={props.sizes as string | undefined}
      />

      <Show when={imgMeta().preload}>
        <ImagePreload imgAttributes={imgAttributes()} />
      </Show>
    </>
  );
};
