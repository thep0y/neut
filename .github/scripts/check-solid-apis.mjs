#!/usr/bin/env node
/**
 * Solid 1 遗留 API 守卫（迁移完成后的回归防线）。
 *
 * Solid 2 里这些写法要么是编译错误、要么语义已变，但代码评审时很容易被
 * "看起来能跑"的片段带回来：
 * - `solid-js/web` / `solid-js/store`：Solid 2 分别改为 `@solidjs/web`、`solid-js`；
 * - `splitProps` / `mergeProps` / `onMount`：分别改为 `omit` / `merge` / `onSettled`；
 * - `<Dynamic>`：改为 `dynamic()` 工厂；
 * - `classList=`：Solid 2 不再支持原生 classList prop，对象/数组合并进 `class`；
 * - `createTrackedEffect`：Solid 2 已弃用，改用 `createEffect(compute, apply)`。
 *
 * 只扫描真实源码（src / packages），测试与文档不参与——历史文档可以提到它们。
 * 用法：`node .github/scripts/check-solid-apis.mjs`（退出码 1 = 有违规）
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const ROOTS = ["src", "packages"];
const SKIP_DIRS = new Set(["node_modules", "dist", "coverage"]);
const RULES = [
  {
    pattern: /from\s+["']solid-js\/(web|store)["']/,
    message:
      "Solid 1 导入路径：请用 @solidjs/web（JSX/DOM 能力）或 solid-js（store）",
  },
  {
    pattern: /\bsplitProps\s*\(/,
    message:
      "Solid 1 的 splitProps：Solid 2 用 omit(props, ...keys) / 显式取值",
  },
  {
    pattern: /\bmergeProps\s*\(/,
    message: "Solid 1 的 mergeProps：Solid 2 用 merge(defaults, props)",
  },
  {
    pattern: /\bonMount\s*\(/,
    message:
      "Solid 1 的 onMount：Solid 2 用 onSettled(() => { setup; return teardown })",
  },
  {
    pattern: /<Dynamic[\s>/]/,
    message: "已废弃的 <Dynamic>：Solid 2 用 dynamic(() => component)",
  },
  {
    pattern: /\bclassList\s*=/,
    message: "Solid 2 不支持原生 classList prop：把对象/数组形式合并进 class",
  },
  {
    pattern: /\bcreateTrackedEffect\s*\(/,
    message:
      "已弃用的 createTrackedEffect：拆分 createEffect(compute, apply) 或 onSettled",
  },
];

/** 递归收集需要检查的源码文件 */
async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full)));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

/** 注释行里的示例代码不算违规 */
function isCommentLine(line) {
  const trimmed = line.trim();
  return (
    trimmed.startsWith("//") ||
    trimmed.startsWith("*") ||
    trimmed.startsWith("/*")
  );
}

const violations = [];
for (const root of ROOTS) {
  let files;
  try {
    files = await collectFiles(root);
  } catch {
    continue; // 某些 checkout 可能没有 packages/
  }
  for (const file of files) {
    const source = await readFile(file, "utf8");
    const lines = source.split("\n");
    lines.forEach((line, index) => {
      if (isCommentLine(line)) return;
      for (const rule of RULES) {
        if (rule.pattern.test(line)) {
          violations.push({
            file,
            line: index + 1,
            message: rule.message,
            excerpt: line.trim().slice(0, 120),
          });
        }
      }
    });
  }
}

if (violations.length > 0) {
  console.error("检测到 Solid 1 遗留 API / 已废弃模式：");
  for (const violation of violations) {
    console.error(`  ${violation.file}:${violation.line}`);
    console.error(`    ${violation.message}`);
    console.error(`    > ${violation.excerpt}`);
  }
  process.exit(1);
}

console.log("Solid 2 API 守卫通过：没有发现 Solid 1 遗留 API / 已废弃模式。");
