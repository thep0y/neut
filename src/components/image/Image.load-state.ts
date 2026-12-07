import { computeImgStyle, computePlaceholderStyle } from "./Image.style";
import type {
  ImageProps,
  ImgProps,
  ImgPropsResult,
  StaticResolution,
} from "./Image.types";

interface ImageStateInputs {
  fill: boolean;
  style: ImageProps["style"];
  placeholder: string;
  blurDataURL: string | undefined;
  stat: StaticResolution;
  widthInt: number | undefined;
  heightInt: number | undefined;
}

/**
 * 只重算依赖「加载状态」的两段样式。
 *
 * getImgProps 里还有 dev 校验、loader 调用、LCP 登记等副作用，每次
 * blurComplete/showAltText 变化都重跑会重复调用自定义 loader；派生结果只
 * 保留与加载状态无关的部分，这里用 meta.state 补上最终样式。
 */
export function applyImageLoadState(
  result: ImgPropsResult,
  state: { blurComplete: boolean; showAltText: boolean },
): ImgProps {
  const raw = result.meta.state as ImageStateInputs;
  const imgStyle = computeImgStyle({
    fill: raw.fill,
    showAltText: state.showAltText,
    style: raw.style,
  });
  const placeholderStyle = computePlaceholderStyle({
    blurComplete: state.blurComplete,
    placeholder: raw.placeholder,
    blurDataURL: raw.blurDataURL,
    stat: raw.stat,
    widthInt: raw.widthInt,
    heightInt: raw.heightInt,
    imgStyle,
  });
  return { ...result.props, style: { ...imgStyle, ...placeholderStyle } };
}
