#!/usr/bin/env node
/**
 * 增量测试：只跑**受本次改动影响**的测试文件，而不是全量 456 个。
 *
 * 背景：全量跑一次约 1m50s（其中 jsdom 环境重建占了 1/4 以上的 CPU），
 * 而日常改一个组件往往只影响它自己与少数消费者。
 *
 * ## 思路
 *
 * 用 vitest 自带的 `--changed <base>`，它基于模块图找出"导入了改动文件"的测试。
 * 但直接用它有三个坑，本脚本负责兜住：
 *
 * 1. **基础设施改了就全量跑**。`vitest.config.ts` / `vitest.setup.ts` / `tsconfig.json` /
 *    `package.json` / biome 配置等一旦变动，影响面是全局的，模块图推不出来。
 * 2. **测试脚手架（`tests/**` 里的共享 helper）改了要按引用者扩散**。
 *    `tests/components/foo/test-utils.ts` 自己不匹配 `*.test.ts*`，
 *    不处理的话改了它一个测试都不会被选中。
 * 3. **新增/删除文件**也要纳入（`--changed` 覆盖了，但这里显式说明）。
 *
 * ## 与覆盖率门禁的关系
 *
 * **增量跑不校验覆盖率**（只跑一部分测试时全仓 100% 必然失败）。
 * 它只用于开发时的快速反馈；提交前与 CI 仍然跑全量 `bun run test:coverage`。
 * 详见 TESTING.md §10。
 *
 * 用法：
 *   node .github/scripts/test-affected.mjs                # 与 HEAD 比较
 *   node .github/scripts/test-affected.mjs --base main    # 与 main 比较（CI）
 *   node .github/scripts/test-affected.mjs --dry-run      # 只打印将跑哪些文件
 *   node .github/scripts/test-affected.mjs --fallback-full # 无法确定影响面时全量
 */

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

/**
 * 这些文件一改，影响面就是全局的，直接全量。
 *
 * 注意是**精确清单**而不是整个目录：`.github/scripts/` 里的
 * `coverage-comment.mjs` 只生成 PR 评论、`test-affected.mjs` 就是本脚本，
 * 它们都不参与测试执行，没必要因此触发全量。
 */
const GLOBAL_TRIGGERS = [
  "vitest.config.ts",
  "vitest.setup.ts",
  "tests/utils/diagnostics.ts",
  "vite.config.ts",
  "vite.shared.ts",
  "packages/positioner/vitest.config.ts",
  "packages/positioner/vitest.setup.ts",
  "packages/positioner/tsconfig.json",
  "packages/positioner/package.json",
  "tsconfig.json",
  "package.json",
  "bun.lock",
  "bun.lockb",
  "biome.json",
  ".github/workflows/pr-check.yml",
  ".github/scripts/check-solid-apis.mjs",
  "TESTING.md",
];

const ROOT_VITEST = ["vitest", "run"];
const POSITIONER_VITEST = [
  "vitest",
  "run",
  "--config",
  "packages/positioner/vitest.config.ts",
];

/**
 * 执行 git 并返回输出。
 *
 * **不要在这里对整体做 trim**：`git status --porcelain` 的第一行是
 * ` M path`（状态码前导空格是有意义的），整体 trim 会把首行的前导空格吃掉，
 * 于是按固定偏移切路径时整份列表都会错位一位
 * （`.github/...` 会变成 `github/...`、`src/...` 会变成 `rc/...`）。
 * 需要清理时由调用方逐行处理。
 */
function git(args) {
  return execFileSync("git", args, { encoding: "utf8" });
}

/** 解析参数：--base <ref> / --dry-run / --fallback-full */
function parseArgs(argv) {
  const out = { base: "HEAD", dryRun: false, fallbackFull: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--base") out.base = argv[++i];
    else if (arg === "--dry-run") out.dryRun = true;
    else if (arg === "--fallback-full") out.fallbackFull = true;
  }
  return out;
}

/**
 * 列出改动文件（相对 base）。
 *
 * 用三点 `base...HEAD` 比较的是「HEAD 相对 merge-base 的改动」，
 * 这正是 PR 场景想要的；本地开发时 base=HEAD 则退化成"工作区相对 HEAD"，
 * 因此还要合并 `git status` 里的未提交改动。
 */
function changedFiles(base) {
  const committed =
    base === "HEAD"
      ? []
      : git(["diff", "--name-only", `${base}...HEAD`])
          .split("\n")
          .filter(Boolean);
  const working = git(["status", "--porcelain"])
    .split("\n")
    .filter(Boolean)
    // porcelain 格式固定是 `XY <path>`（两位状态码 + 一个空格），
    // 因此路径从第 3 个字符开始
    .map((line) => line.slice(3).trim())
    // 重命名/复制行是 `old -> new`，取新路径
    .map((p) => (p.includes(" -> ") ? p.split(" -> ")[1] : p))
    .filter(Boolean);
  return [...new Set([...committed, ...working])];
}

/** 是否触碰了全局基础设施 */
function touchesGlobal(files) {
  return files.filter((f) =>
    GLOBAL_TRIGGERS.some((t) => (t.endsWith("/") ? f.startsWith(t) : f === t)),
  );
}

/**
 * 找出「import 了被改动的测试脚手架」的测试文件。
 *
 * 只处理 `tests/` 下非 `*.test.*` 的文件（helper / fixture / 脚手架）：
 * 它们不会被 vitest 当成测试，但被别的测试 import，改了必须让引用者重跑。
 *
 * 匹配的是**具体的 import 语句**而不是"出现过的子串"——
 * 后者会把名字里恰好含 `test-utils` 的其它模块也一起拖进来
 *（实测会从 1 个误扩到 100 个文件）。仓库里引用脚手架统一走 `~tests/` 别名
 *（TESTING.md §3），因此按别名精确匹配即可，必要时再补相对路径。
 */
function testsDependingOnHelpers(helperFiles) {
  if (helperFiles.length === 0) return [];
  const allTests = git(["ls-files", "tests"])
    .split("\n")
    .map((f) => f.trim())
    .filter((f) => /\.(test|spec)\.(ts|tsx)$/.test(f));

  // 去扩展名的别名形式：tests/a/b.ts -> ~tests/a/b
  const aliases = helperFiles.map(
    (f) => `~tests/${f.replace(/^tests\//, "").replace(/\.(ts|tsx)$/, "")}`,
  );

  const hits = [];
  for (const test of allTests) {
    let source;
    try {
      source = readFileSync(test, "utf8");
    } catch {
      continue;
    }
    if (aliases.some((alias) => source.includes(alias))) hits.push(test);
  }
  return hits;
}

function runSuite(args, dryRun) {
  console.log(
    `\n运行：bunx ${args.join(" ")}${args.includes("--changed") ? "（不校验覆盖率）" : ""}`,
  );
  if (dryRun) return 0;
  const run = spawnSync("bunx", args, { stdio: "inherit" });
  return run.status ?? 1;
}

function runAndExit(runs, dryRun) {
  for (const args of runs) {
    const status = runSuite(args, dryRun);
    if (status !== 0) process.exit(status);
  }
  process.exit(0);
}

function main() {
  const { base, dryRun, fallbackFull } = parseArgs(process.argv.slice(2));

  if (!existsSync(".git")) {
    console.error("不在 git 仓库根目录下运行");
    process.exit(2);
  }

  const changed = changedFiles(base);
  if (changed.length === 0) {
    console.log("没有检测到改动，无需跑测试。");
    return;
  }

  console.log(`改动文件 ${changed.length} 个：`);
  for (const f of changed.slice(0, 20)) console.log(`  ${f}`);
  if (changed.length > 20) console.log(`  …（其余 ${changed.length - 20} 个）`);

  const global = touchesGlobal(changed);
  if (global.length > 0 || fallbackFull) {
    const reason =
      global.length > 0
        ? `触碰了全局基础设施：${global.join(", ")}`
        : "指定了 --fallback-full";
    console.log(
      `\n${reason} → 跑**全量**测试（覆盖率门禁请用 bun run test:coverage）`,
    );
    runAndExit([ROOT_VITEST, POSITIONER_VITEST], dryRun);
  }

  // 方案：让 vitest 自己按模块图挑（--changed），再补上"改了脚手架"的情况。
  const helperFiles = changed.filter(
    (f) => f.startsWith("tests/") && !/\.(test|spec)\.(ts|tsx)$/.test(f),
  );
  const helperDependents = testsDependingOnHelpers(helperFiles);

  // 脚手架改动与源码改动可能同时出现：两批都要跑，取并集而不是二选一。
  // vitest 的 --changed 不认识「脚手架 → 引用者」，所以先单独跑引用者，
  // 再跑 --changed 覆盖源码改动波及的测试。
  const runs = [];
  if (helperDependents.length > 0) {
    console.log(
      `\n有 ${helperFiles.length} 个测试脚手架被改动，额外选中 ${helperDependents.length} 个引用它的测试文件：`,
    );
    for (const f of helperDependents.slice(0, 10)) console.log(`  ${f}`);
    if (helperDependents.length > 10) {
      console.log(`  …（其余 ${helperDependents.length - 10} 个）`);
    }
    runs.push(["vitest", "run", ...helperDependents]);
  }
  runs.push(["vitest", "run", "--changed", base]);
  const touchesPositioner = changed.some(
    (f) =>
      f.startsWith("packages/positioner/") ||
      f === "tests/utils/diagnostics.ts",
  );
  if (touchesPositioner) runs.push(POSITIONER_VITEST);

  runAndExit(runs, dryRun);
}
main();
