import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/**
 * 客户端 / SSR / dev 三份构建共用的入口扫描、别名与 external 判定。
 *
 * 之前 vite.config.ts 与 vite.config.ssr.ts 各自复制了一份入口扫描逻辑，
 * 新增 dev（development 条件）构建时再抄一份就容易漂移：某个入口只在某一侧
 * 产出，消费者按条件解析到不存在的文件。这里收敛为单一实现。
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
 * 依赖外置判定：positioner 打进产物，源码内部模块打进产物，
 * 其余 node_modules 依赖保持 external（由消费者安装）。
 */
export function isLibraryExternal(id: string): boolean {
  if (id === "@neut/positioner" || id.startsWith("@neut/positioner/")) {
    return false;
  }
  // lucide 的默认产物是预编译客户端模块（顶层 template()），外部化后消费者
  // hydrate 时会因无法认领 SSR 节点而失败；与 SSR 构建一样走 solid 源码条件内联。
  if (id === "@lucide/solid" || id.startsWith("@lucide/solid/")) {
    return false;
  }
  if (id.startsWith("~") || id.startsWith(".") || path.isAbsolute(id)) {
    return false;
  }
  return true;
}
