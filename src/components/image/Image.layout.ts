import type { ImageConfig, ImageConfigComplete } from "./Image.types";

/** 合并 deviceSizes / imageSizes 得到 allSizes，并按升序排列（不改动入参） */
export function normalizeConfig(
  c: ImageConfig | ImageConfigComplete,
): ImageConfig {
  if ("allSizes" in c) return c as ImageConfig;
  return {
    ...c,
    allSizes: [...c.deviceSizes, ...c.imageSizes].sort((a, b) => a - b),
    deviceSizes: [...c.deviceSizes].sort((a, b) => a - b),
    qualities: c.qualities ? [...c.qualities].sort((a, b) => a - b) : undefined,
  };
}
