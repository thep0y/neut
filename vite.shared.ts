import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/**
 * 客户端与 SSR 构建共用的入口扫描、别名与 external 判定。
 *
 * 之前 vite.config.ts 与 vite.config.ssr.ts 各自复制了一份入口扫描逻辑，
 * 后续再新增构建时容易漂移：某个入口只在某一侧产出，消费者按条件解析到
 * 不存在的文件。这里收敛为单一实现。
 */

export const repoRoot = path.resolve(import.meta.dirname, ".");

/** 扫描 src/components 下每个子目录的 index.ts，以及 hooks/utils 的入口 */
export function buildEntries(): Record<string, string> {
  const dirs = {
    components: path.resolve(repoRoot, "src/components"),
    hooks: path.resolve(repoRoot, "src/hooks"),
    utils: path.resolve(repoRoot, "src/utils"),
  };
  const entries: Record<string, string> = {
    index: path.resolve(repoRoot, "src/index.ts"),
  };

  for (const [dirName, dirPath] of Object.entries(dirs)) {
    const entry = path.resolve(dirPath, "index.ts");
    if (existsSync(entry)) entries[`${dirName}/index`] = entry;
    if (!existsSync(dirPath)) continue;

    for (const folder of readdirSync(dirPath)) {
      if (!statSync(path.resolve(dirPath, folder)).isDirectory()) continue;
      const indexPath = path.resolve(dirPath, folder, "index.ts");
      if (existsSync(indexPath))
        entries[`${dirName}/${folder}/index`] = indexPath;
    }
  }

  return entries;
}

export const libraryAlias = {
  "~": path.resolve(repoRoot, "./src"),
  "@neut/positioner": path.resolve(repoRoot, "./packages/positioner/src"),
};

/**
 * positioner 源码经 preserveModules 输出到 dist/packages/positioner/src，
 * 但 unplugin-dts 会按源码布局生成指向 dist 外的相对路径。
 * 写声明文件前，把这类路径按“声明文件的最终输出位置”重算到 dist 内。
 */
const POSITIONER_SOURCE_SPECIFIER =
  /(["'])((?:\.\.\/)+packages\/positioner\/src(?:\/[^"']*)?)\1/g;

export function rewritePositionerDtsSpecifiers(
  filePath: string,
  content: string,
  outDir: string,
): string {
  const fileDir = path.dirname(filePath);
  return content.replace(
    POSITIONER_SOURCE_SPECIFIER,
    (_match, quote: string, specifier: string) => {
      const suffix = specifier.slice(
        specifier.indexOf("packages/positioner/src"),
      );
      const target = path.resolve(outDir, suffix);
      let relativePath = path
        .relative(fileDir, target)
        .split(path.sep)
        .join("/");
      if (!relativePath.startsWith(".")) relativePath = `./${relativePath}`;
      return `${quote}${relativePath}${quote}`;
    },
  );
}

/**
 * 依赖外置判定：positioner 打进产物，源码内部模块打进产物，
 * 其余 node_modules 依赖保持 external（由消费者安装）。
 */
export function isLibraryExternal(id: string): boolean {
  if (id === "@neut/positioner" || id.startsWith("@neut/positioner/")) {
    return false;
  }
  // 注意：不要内联 @lucide/solid。它是 peerDependency，消费者会自己安装；
  // 一旦内联，preserveModules 会把依赖以「dist/node_modules/.bun/<pkg>@<ver>_<hash>/…
  // 的物理路径」写进产物（import 直接指向该文件），后果是：
  // 1. 产物绑定本机 bun 虚拟仓路径与哈希，发布包里塞进第二份图标实现；
  // 2. 绕开 @lucide/solid 的 exports 条件，消费者拿不到 "solid" 源码条件，
  //    SSR/hydration 反而更容易错位。
  // 正确做法是保持 external，由消费者的 Solid 构建按 "solid" 条件解析。
  if (id.startsWith("~") || id.startsWith(".") || path.isAbsolute(id)) {
    return false;
  }
  return true;
}
