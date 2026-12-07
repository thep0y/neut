/**
 * `getImgProps`：把 `<Image>` 的 props 解析成原生 `<img>` 可用的属性集。
 *
 * 单一职责：**编排**各专项模块的结果——
 * - 静态导入识别 / 数值解析 → `./lib/static-import`
 * - URL 与 srcSet 生成 → `./lib/loader`
 * - blur 占位样式 → `./lib/blur`
 * - 开发期校验与警告 → `./lib/dev-checks`
 * - 加载完成后的副作用 → `./lib/handle-loading`
 *
 * 本文件不再自己实现上述任何一项，只负责顺序、默认值与最终 `props` / `meta` 组装。
 */

import { imageConfigDefault } from "./Image.config";
import type {
  ImageConfigComplete,
  ImageProps,
  ImgPropsResult,
} from "./Image.types";
import { normalizeConfig } from "./Image.layout";
import { applyDevChecks } from "./Image.dev";
import { computeIsLazy, computeUnoptimized } from "./Image.flags";
import { resolveImageInputs } from "./Image.inputs";
import { buildImgProps } from "./Image.props";
import { computeImgStyle, computePlaceholderStyle } from "./Image.style";
import type { ValidLoadingValue } from "./lib/dev-checks";
import { generateImgAttrs } from "./lib/loader";

// 保持既有导入路径可用：`ImageElement` 从本模块拿 `handleLoading`，
// `Image.types` 从本模块拿 `VALID_LOADING_VALUES` 的类型。
export { handleLoading } from "./lib/handle-loading";
export { VALID_LOADING_VALUES } from "./lib/dev-checks";
export { normalizeConfig } from "./Image.layout";
export { applyImageLoadState } from "./Image.load-state";

export interface GetImgPropsOptions {
  /** 省略时使用内置默认配置（与 ImageConfigContext 的默认值一致） */
  imgConf?: ImageConfigComplete;
  blurComplete: boolean;
  showAltText: boolean;
  /** 由组件在 effect 中执行 dev 校验，避免在 memo compute 里跑副作用 */
  deferDevChecks?: boolean;
}

/**
 * 解析 `<Image>` 的 props。
 *
 * 流程：合并默认值 → 规范化 config → 解析静态导入 → 决定 unoptimized/lazy →
 * 开发期校验 → 计算样式与占位 → 生成 `src`/`srcSet` → 组装结果。
 */
/** 解析后的输入：后续步骤只读这些字段，不再回头读 props */
/**
 * 解析 `<Image>` 的 props。
 *
 * 流程：解析输入（合并默认值 / 布局 / 静态导入）→ 推导 unoptimized 与 lazy →
 * 开发期校验 → 生成样式、src/srcSet → 组装结果。每一步都是独立函数，
 * 本函数只负责顺序与 dev 分支。
 */
export function getImgProps(
  props: ImageProps,
  { imgConf, blurComplete, showAltText, deferDevChecks }: GetImgPropsOptions,
): ImgPropsResult {
  // 先解析配置：下面合并 props 默认值时要读 config.unoptimized
  const config = normalizeConfig(imgConf ?? imageConfigDefault);
  const inputs = resolveImageInputs(props, config);
  const { merged, loader, src, fill } = inputs;

  // unoptimized / lazy 的推导：data:、blob:、config.unoptimized、.svg 都跳过优化
  const pureUnoptimized = computeUnoptimized(merged, config, src) || !src;
  const runDevChecks = () => applyDevChecks(inputs, pureUnoptimized);
  const unoptimized = deferDevChecks ? pureUnoptimized : runDevChecks();
  const isLazy = computeIsLazy(merged, src);

  const imgStyle = computeImgStyle({
    fill,
    showAltText,
    style: inputs.style,
  });
  const placeholderStyle = computePlaceholderStyle({
    blurComplete,
    placeholder: merged.placeholder,
    blurDataURL: inputs.blurDataURL,
    stat: inputs.stat,
    widthInt: inputs.widthInt,
    heightInt: inputs.heightInt,
    imgStyle,
  });

  const imgAttributes = generateImgAttrs({
    config,
    src,
    unoptimized,
    width: inputs.widthInt,
    quality: inputs.qualityInt,
    sizes: inputs.sizes,
    loader,
  });

  const loadingFinal = isLazy ? "lazy" : (merged.loading as ValidLoadingValue);

  return {
    props: buildImgProps({
      others: inputs.others,
      loadingFinal,
      local: {
        fetchpriority: merged.fetchpriority,
        decoding: merged.decoding,
        class: merged.class,
        overrideSrc: merged.overrideSrc,
      },
      widthInt: inputs.widthInt,
      heightInt: inputs.heightInt,
      imgStyle,
      placeholderStyle,
      imgAttributes,
    }),
    meta: {
      unoptimized,
      ...(deferDevChecks && !import.meta.env.PROD ? { runDevChecks } : {}),
      preload: merged.preload || merged.priority,
      placeholder: merged.placeholder,
      fill,
      lcp: import.meta.env.PROD
        ? undefined
        : {
            src: imgAttributes.src,
            loading: loadingFinal,
            placeholder: merged.placeholder,
          },
      state: {
        fill,
        style: inputs.style,
        placeholder: merged.placeholder,
        blurDataURL: inputs.blurDataURL,
        stat: inputs.stat,
        widthInt: inputs.widthInt,
        heightInt: inputs.heightInt,
      },
    },
  };
}

// ─── 私有步骤 ─────────────────────────────────────────────────────────────────
