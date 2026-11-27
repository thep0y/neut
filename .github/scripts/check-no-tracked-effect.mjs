#!/usr/bin/env node
/**
 * 禁止使用 Solid 1 迁移辅助 API（见 AGENTS.md "Solid 惯用法"）。
 *
 * `createTrackedEffect` 在 Solid 2 已标记 deprecated：它把依赖跟踪与副作用放在
 * 同一个作用域，可能导致单次变更多次运行或撕裂读。正确写法是
 * `createEffect(compute, apply)` 或 `onSettled(() => { setup; return teardown })`。
 *
 * 只扫描真实源码（src / packages），测试与文档不参与——历史文档可以提到它。
 * 用法：`node .github/scripts/check-no-tracked-effect.mjs`（退出码 1 = 有违规）
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const ROOTS = ["src", "packages"];
const NEEDLE = "createTrackedEffect";
const SKIP_DIRS = new Set(["node_modules", "dist", "coverage"]);

/** 递归收集需要检查的源码文件 */
async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full)));
    } else if (/.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const violations = [];
for (const root of ROOTS) {
  for (const file of await collectFiles(root)) {
    const lines = (await readFile(file, "utf8")).split("\n");
    lines.forEach((line, index) => {
      if (line.includes(NEEDLE)) {
        violations.push(`${file}:${index + 1}: ${line.trim()}`);
      }
    });
  }
}

if (violations.length > 0) {
  console.error(
    `检测到 ${violations.length} 处已弃用的 ${NEEDLE}（见 AGENTS.md "Solid 惯用法"）：`,
  );
  for (const item of violations) console.error(`  ${item}`);
  process.exit(1);
}
console.log(`未发现 ${NEEDLE}，源码已完全使用 Solid 2 的 createEffect/onSettled。`);
