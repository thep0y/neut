#!/usr/bin/env node
/**
 * 文档导入守卫：确保 README / docs 里的示例 import 真的能从 @neut/ui 解析到。
 *
 * 文档示例是最容易腐化的地方：组件改名、子导出删除、包导出路径调整后，
 * 示例仍然"看起来对"。这个脚本解析 Markdown 代码块里的 import 语句，
 * 与源码的实际导出面比对：
 * - `@neut/ui`            → src/index.ts 的递归导出集；
 * - `@neut/ui/hooks`      → src/hooks/index.ts；
 * - `@neut/ui/utils`      → src/utils/index.ts；
 * - `@neut/ui/components/<name>` → src/components/<name>/index.ts。
 *
 * 纯静态解析（与源码同一份规则：export 声明 / export {} / export * from），
 * 不依赖构建产物。用法：`node .github/scripts/check-docs.mjs`。
 */
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const DOC_FILES_SPEC = ["README.md", "README.zh-CN.md", "docs"];
const SKIP_DIRS = new Set(["node_modules", "dist", "coverage"]);

async function collectMarkdown(entry) {
  const full = path.join(root, entry);
  if (!existsSync(full)) return [];
  const stat = await import("node:fs").then((m) => m.statSync(full));
  if (stat.isFile()) return [full];
  const out = [];
  for (const e of await readdir(full, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    out.push(...(await collectMarkdown(path.join(entry, e.name))));
  }
  return out;
}

async function collectSource(dir) {
  const out = [];
  for (const e of await readdir(path.join(root, dir), {
    withFileTypes: true,
  })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await collectSource(rel)));
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(rel.replaceAll("\\", "/"));
  }
  return out;
}

const sourceFiles = new Set(await collectSource("src"));
const exportsByFile = new Map();
const starsByFile = new Map();

function resolveId(fromFile, spec) {
  let base = null;
  if (spec.startsWith("~/")) {
    // 源码内部别名 ~/* → src/*
    base = `src/${spec.slice(2)}`;
  } else if (spec.startsWith(".")) {
    base = path.posix.normalize(
      path.posix.join(path.posix.dirname(fromFile), spec),
    );
  }
  if (!base) return null;
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
  ]) {
    if (sourceFiles.has(candidate)) return candidate;
  }
  return null;
}

for (const file of sourceFiles) {
  const source = await readFile(path.join(root, file), "utf8");
  const names = new Set();
  const stars = [];

  for (const match of source.matchAll(
    /^export\s+(?:declare\s+)?(?:async\s+)?(?:function|const|let|class|type|interface|enum)\s+([A-Za-z_$][\w$]*)/gm,
  )) {
    names.add(match[1]);
  }
  // 具名导出可能跨多行：`export {\n A,\n B\n} from "..."`
  for (const match of source.matchAll(
    /^export\s+(?:type\s+)?\{([^}]*)\}(?:\s*from\s*["'][^"']+["'])?/gm,
  )) {
    for (const part of match[1].split(",")) {
      const exported = part
        .trim()
        .split(/\s+as\s+/)
        .pop();
      if (exported) names.add(exported);
    }
  }
  for (const match of source.matchAll(
    /^export\s*\*\s*from\s*["']([^"']+)["']/gm,
  )) {
    const target = resolveId(file, match[1]);
    if (target) stars.push(target);
  }

  exportsByFile.set(file, names);
  if (stars.length > 0) starsByFile.set(file, stars);
}

/** 递归解析某个入口文件的完整导出集 */
function resolveExports(entry, seen = new Set()) {
  if (!entry || seen.has(entry) || !sourceFiles.has(entry)) return new Set();
  seen.add(entry);
  const names = new Set(exportsByFile.get(entry) ?? []);
  for (const target of starsByFile.get(entry) ?? []) {
    for (const name of resolveExports(target, seen)) names.add(name);
  }
  return names;
}

const rootExports = resolveExports("src/index.ts");
const subpathExports = {
  "@neut/ui/hooks": resolveExports("src/hooks/index.ts"),
  "@neut/ui/utils": resolveExports("src/utils/index.ts"),
};
for (const file of sourceFiles) {
  const match = file.match(/^src\/components\/([^/]+)\/index\.ts$/);
  if (match) {
    subpathExports[`@neut/ui/components/${match[1]}`] = resolveExports(file);
  }
}

const docs = [];
for (const spec of DOC_FILES_SPEC) docs.push(...(await collectMarkdown(spec)));

const violations = [];
for (const file of docs) {
  const source = await readFile(file, "utf8");
  // 只看代码块，避免叙述性文字里的 "@neut/ui" 误报
  const fences = source.match(/```[\w-]*\n([\s\S]*?)```/g) ?? [];
  for (const fence of fences) {
    const body = fence.replace(/^```[\w-]*\n/, "").replace(/```$/, "");
    for (const match of body.matchAll(
      /import\s+(?:type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']/g,
    )) {
      const clause = match[1];
      const specifier = match[2];
      if (!specifier.startsWith("@neut/ui")) continue;
      if (specifier === "@neut/ui/ui.css") continue;

      let available = rootExports;
      if (specifier !== "@neut/ui") {
        available = subpathExports[specifier];
        if (!available) {
          violations.push({
            file,
            specifier,
            detail: "未知的 @neut/ui 子路径导出",
          });
          continue;
        }
      }

      // 只校验具名导入；默认导入/命名空间导入跳过
      const braces = clause.match(/\{([^}]*)\}/);
      if (!braces) continue;
      for (const part of braces[1].split(",")) {
        const imported = part
          .trim()
          .replace(/^type\s+/, "")
          .split(/\s+as\s+/)[0]
          ?.trim();
        if (!imported) continue;
        if (!available.has(imported)) {
          violations.push({
            file,
            specifier,
            detail: `导入了不存在的导出：${imported}`,
          });
        }
      }
    }
  }
}

// 组件目录覆盖守卫：新增组件必须同步进 docs/components.md，避免"代码有、文档没有"。
const componentsDocPath = path.join(root, "docs/components.md");
const componentsDoc = await readFile(componentsDocPath, "utf8");
// 只认组件表格第一列的粗体组件名（如 **ButtonGroup**），不再对整篇文档做
// 子串匹配：否则 Table 会被 Data Table 顺带满足、Toggle 会被 ToggleGroup 满足。
const documentedComponents = new Set(
  [...componentsDoc.matchAll(/^\|\s*\*\*([A-Za-z0-9]+)\*\*\s*\|/gm)].map(
    (match) => match[1].toLowerCase(),
  ),
);
const componentDirs = (
  await readdir(path.join(root, "src/components"), { withFileTypes: true })
)
  .filter((entry) => entry.isDirectory())
  // 与 buildEntries() 同一口径：只有带 index.ts 的目录才是真实公开入口，
  // 空目录/未完成目录不应被要求登记进文档。
  .filter((entry) =>
    existsSync(path.join(root, "src/components", entry.name, "index.ts")),
  )
  .map((entry) => entry.name);
const undocumentedComponents = componentDirs.filter(
  (name) => !documentedComponents.has(name.replace(/-/g, "").toLowerCase()),
);

// 本地相对链接守卫：文档间/文档到源码目录的链接必须真实存在。
// 代码块里的示例不参与（那里可能是伪路径）。
const linkViolations = [];
for (const file of docs) {
  const source = await readFile(file, "utf8");
  const withoutFences = source.replace(/```[\s\S]*?```/g, "");
  for (const match of withoutFences.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const href = match[1].trim();
    if (/^(?:https?:|mailto:|#)/.test(href)) continue;
    const clean = href.split("#")[0];
    if (!clean) continue;
    const target = path.resolve(path.dirname(file), clean);
    if (!existsSync(target)) {
      linkViolations.push({ file, href });
    }
  }
}

if (
  violations.length > 0 ||
  linkViolations.length > 0 ||
  undocumentedComponents.length > 0
) {
  if (violations.length > 0) {
    console.error("文档示例里存在无法解析的 @neut/ui 导入：");
    for (const violation of violations) {
      console.error(
        `  ${path.relative(root, violation.file)} [${violation.specifier}] ${violation.detail}`,
      );
    }
  }
  if (linkViolations.length > 0) {
    console.error("文档里存在无法解析的本地链接：");
    for (const violation of linkViolations) {
      console.error(
        `  ${path.relative(root, violation.file)} -> ${violation.href}`,
      );
    }
  }
  if (undocumentedComponents.length > 0) {
    console.error("以下组件目录未登记进 docs/components.md：");
    for (const name of undocumentedComponents) console.error(`  ${name}`);
  }
  process.exit(1);
}

console.log(
  `文档守卫通过：${docs.length} 份文档的示例 import 可解析，本地相对链接均存在，${componentDirs.length} 个组件目录均已登记。`,
);
