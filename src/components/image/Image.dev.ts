import type { ResolvedImageInputs } from "./Image.inputs";
import { runDevChecks } from "./lib/dev-checks";

/** 开发期校验；返回可能被改写的 unoptimized（src 为空时强制 true） */
export function applyDevChecks(
  inputs: ResolvedImageInputs,
  unoptimized: boolean,
): boolean {
  if (import.meta.env.PROD) return unoptimized;

  const { merged, config, loader, src, style, blurDataURL } = inputs;
  return runDevChecks({
    src,
    config,
    loader,
    fill: inputs.fill,
    widthInt: inputs.widthInt,
    heightInt: inputs.heightInt,
    qualityInt: inputs.qualityInt,
    unoptimized,
    style,
    props: {
      width: merged.width,
      height: merged.height,
      loading: merged.loading,
      priority: merged.priority,
      preload: merged.preload,
      placeholder: merged.placeholder,
      blurDataURL,
    },
    otherKeys: Object.keys(inputs.others),
    hasOnLoadingComplete: Boolean(merged.onLoadingComplete),
  });
}
