import { getImageBlurSvg, getPlaceholderStyle } from "./lib/blur";
import type {
  ImageProps,
  PlaceholderStyle,
  StaticResolution,
} from "./Image.types";

/** 最终内联样式的类型：由 `Object.assign` 合并出来的 CSS 属性集合 */
export type ImgStyle = NonNullable<ImageProps["style"]>;

interface ImgStyleOptions {
  fill: boolean;
  showAltText: boolean;
  style: ImageProps["style"];
}

/**
 * 组装最终内联样式。
 * - `fill` 时补齐绝对定位与 100% 宽高（`object-fit` / `object-position` 透传）
 * - 不显示 alt 文本时用 `color: transparent` 隐藏浏览器自带的替代文字
 * - 调用方传入的 `style` 最后合并，优先级最高
 */
export function computeImgStyle({
  fill,
  showAltText,
  style,
}: ImgStyleOptions): ImgStyle {
  return Object.assign(
    fill
      ? {
          position: "absolute",
          height: "100%",
          width: "100%",
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
        }
      : {},
    showAltText ? {} : { color: "transparent" },
    style,
  ) as ImgStyle;
}

interface PlaceholderOptions {
  blurComplete: boolean;
  placeholder: string;
  blurDataURL: string | undefined;
  stat: StaticResolution;
  widthInt: number | undefined;
  heightInt: number | undefined;
  imgStyle: ImgStyle;
}

/** 计算占位背景图（blur SVG 或自定义 data URL），再交给 `lib/blur` 生成样式 */
export function computePlaceholderStyle({
  blurComplete,
  placeholder,
  blurDataURL,
  stat,
  widthInt,
  heightInt,
  imgStyle,
}: PlaceholderOptions): PlaceholderStyle {
  // 已解码完成或 placeholder=empty 时不显示占位
  if (blurComplete || placeholder === "empty") return {};

  const objectFit = imgStyle["object-fit"] as string | undefined;
  const objectPosition = imgStyle["object-position"] as string | undefined;

  const backgroundImage =
    placeholder === "blur"
      ? `url("data:image/svg+xml;charset=utf-8,${getImageBlurSvg({
          widthInt,
          heightInt,
          blurWidth: stat.blurWidth,
          blurHeight: stat.blurHeight,
          blurDataURL,
          objectFit,
        })}")`
      : `url("${placeholder}")`; // 形如 data:image/...

  return getPlaceholderStyle({
    blurComplete,
    placeholder,
    objectFit,
    objectPosition,
    backgroundImage,
  });
}
