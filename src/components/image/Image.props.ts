import type { ImgStyle } from "./Image.style";
import type { ImageProps, ImgProps, PlaceholderStyle } from "./Image.types";
import type { ValidLoadingValue } from "./lib/dev-checks";

interface BuildPropsOptions {
  others: Record<string, unknown>;
  loadingFinal: ValidLoadingValue;
  local: Pick<
    ImageProps,
    "fetchpriority" | "decoding" | "class" | "overrideSrc"
  >;
  widthInt: number | undefined;
  heightInt: number | undefined;
  imgStyle: ImgStyle;
  placeholderStyle: PlaceholderStyle;
  imgAttributes: {
    src: string;
    srcSet: string | undefined;
    sizes: string | undefined;
  };
}

/** 组装最终写进 `<img>` 的属性集 */
export function buildImgProps({
  others,
  loadingFinal,
  local,
  widthInt,
  heightInt,
  imgStyle,
  placeholderStyle,
  imgAttributes,
}: BuildPropsOptions): ImgProps {
  return {
    ...others,
    loading: loadingFinal,
    fetchpriority: local.fetchpriority,
    width: widthInt,
    height: heightInt,
    decoding: local.decoding,
    class: local.class,
    style: { ...imgStyle, ...placeholderStyle },
    sizes: imgAttributes.sizes,
    srcSet: imgAttributes.srcSet,
    src: local.overrideSrc || imgAttributes.src,
  } as ImgProps;
}
