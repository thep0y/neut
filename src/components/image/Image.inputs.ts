import { merge, omit } from "solid-js";
import type {
  ImageConfig,
  ImageLoaderWithConfig,
  ImageProps,
  PlaceholderValue,
  StaticImport,
  StaticResolution,
} from "./Image.types";
import { defaultLoader } from "./lib/loader";
import { getInt, isStaticImport, isStaticRequire } from "./lib/static-import";

export interface ResolvedImageInputs {
  config: ImageConfig;
  merged: ReturnType<typeof resolveMergedProps>;
  others: Record<string, unknown>;
  loader: ImageLoaderWithConfig;
  style: ImageProps["style"];
  sizes: string | undefined;
  fill: boolean;
  stat: ReturnType<typeof resolveStaticImport>;
  widthInt: number | undefined;
  heightInt: number | undefined;
  blurDataURL: string | undefined;
  placeholder: PlaceholderValue;
  src: string;
  qualityInt: number | undefined;
}

/** 合并默认值并解析出布局、静态导入与 src/quality 等基础输入 */
function resolveMergedProps(props: ImageProps, config: ImageConfig) {
  return merge(
    {
      fill: false,
      priority: false,
      preload: false,
      placeholder: "empty",
      unoptimized: config.unoptimized,
      decoding: "async",
    } as const,
    props,
  );
}

const OMITTED_IMAGE_KEYS = [
  "src",
  "loader",
  "quality",
  "width",
  "height",
  "fill",
  "sizes",
  "priority",
  "placeholder",
  "blurDataURL",
  "unoptimized",
  "overrideSrc",
  "onLoad",
  "onLoadingComplete",
  "style",
  "preload",
  "loading",
  "fetchpriority",
  "class",
  "decoding",
] as const;

export function resolveImageInputs(
  props: ImageProps,
  config: ImageConfig,
): ResolvedImageInputs {
  const merged = resolveMergedProps(props, config);
  const others = omit(merged, ...OMITTED_IMAGE_KEYS);

  const loader: ImageLoaderWithConfig = merged.loader || defaultLoader;

  // 静态导入（`import img from "./x.png"`）决定 src 与推导出的宽高
  const stat = resolveStaticImport(merged, merged.fill);
  const blurDataURL = merged.blurDataURL || stat.blurDataURL;
  // merge 的默认值会被显式 placeholder={undefined} 覆盖，这里统一兜底，
  // 避免后续 dev 校验/占位样式拿到 undefined 崩溃。
  const placeholder = (merged.placeholder ?? "empty") as PlaceholderValue;

  return {
    config,
    merged,
    others,
    loader,
    style: merged.style,
    sizes: typeof merged.sizes === "string" ? merged.sizes : undefined,
    fill: merged.fill,
    stat,
    widthInt: stat.widthInt,
    heightInt: stat.heightInt,
    blurDataURL,
    placeholder,
    src: typeof merged.src === "string" ? merged.src : stat.src,
    qualityInt: getInt(merged.quality),
  };
}

function resolveStaticImport(
  local: {
    src: string | StaticImport;
    width?: string | number;
    height?: string | number;
  },
  fill: boolean,
): StaticResolution {
  const result: StaticResolution = {
    src: "",
    widthInt: getInt(local.width),
    heightInt: getInt(local.height),
    blurDataURL: undefined,
    blurWidth: undefined,
    blurHeight: undefined,
  };

  if (!isStaticImport(local.src)) return result;

  const data = isStaticRequire(local.src) ? local.src.default : local.src;

  if (!data.src) {
    throw new Error(
      `An object should only be passed to the image component src parameter if it comes from a static image import. It must include src. Received ${JSON.stringify(
        data,
      )}`,
    );
  }
  if (!data.height || !data.width) {
    throw new Error(
      `An object should only be passed to the image component src parameter if it comes from a static image import. It must include height and width. Received ${JSON.stringify(
        data,
      )}`,
    );
  }

  result.src = data.src;
  result.blurWidth = data.blurWidth;
  result.blurHeight = data.blurHeight;
  result.blurDataURL = data.blurDataURL;

  if (!fill) {
    if (!result.widthInt && !result.heightInt) {
      result.widthInt = data.width;
      result.heightInt = data.height;
    } else if (result.widthInt && !result.heightInt) {
      result.heightInt = Math.round(
        data.height * (result.widthInt / data.width),
      );
    } else if (!result.widthInt && result.heightInt) {
      result.widthInt = Math.round(
        data.width * (result.heightInt / data.height),
      );
    }
  }

  return result;
}
