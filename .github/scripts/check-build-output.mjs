#!/usr/bin/env node
/**
 * 构建产物守卫：防止 positioner 构建再次覆盖 @neut/ui 的根入口。
 *
 * 背景（AUDIT_REPORT.md P0-1）：
 * packages/positioner/vite.config.ts 曾把 rolldown 的 output.dir 写成相对
 * "dist"；该路径按 process.cwd()（仓库根）解析，于是 positioner 的 JS 被写到
 * 根 dist，覆盖 @neut/ui 的 dist/index.js，而 d.ts 却仍写到 packages/positioner/dist。
 *
 * 本脚本在 build:positioner 之后、以及 CI 的 build job 里运行：
 * - positioner 包内必须有 index.js，且导出 createPositioner；
 * - 如果根 dist 已经存在，根入口必须是 UI（含 ./components/ 引用），不能被覆盖；
 * - 根 d.ts 如果存在，必须仍是 UI 的 re-export。
 *
 * 注意：只做产物形状校验，不 import 包（导入会受 Solid 客户端/服务端条件影响）。
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const positionerEntry = path.join(root, "packages/positioner/dist/index.js");
const uiEntry = path.join(root, "dist/index.js");
const uiTypes = path.join(root, "dist/index.d.ts");
const uiCss = path.join(root, "dist/ui.css");
const serverDir = path.join(root, "dist/server");
const devDir = path.join(root, "dist/dev");
const prodImageUtils = path.join(root, "dist/components/image/Image.utils.js");
const imageEntry = path.join(root, "dist/components/image/Image.js");
const devChecksModule = path.join(
  root,
  "dist/components/image/lib/dev-checks.js",
);

const failures = [];

function read(file) {
  try {
    return readFileSync(file, "utf8");
  } catch (error) {
    failures.push(`无法读取 ${path.relative(root, file)}：${error.message}`);
    return "";
  }
}

if (!existsSync(positionerEntry)) {
  failures.push(
    "找不到 packages/positioner/dist/index.js；positioner 的 JS 没有输出到包内 dist。",
  );
} else if (!read(positionerEntry).includes("createPositioner")) {
  failures.push(
    "packages/positioner/dist/index.js 不包含 createPositioner，产物可能不完整。",
  );
}

if (existsSync(uiEntry)) {
  const entry = read(uiEntry);
  if (!entry.includes("./components/")) {
    failures.push(
      "dist/index.js 不是 @neut/ui 的入口（没有 ./components/ 引用），疑似被 positioner 覆盖。",
    );
  }
}

if (existsSync(uiTypes) && !read(uiTypes).includes("./components/accordion")) {
  failures.push(
    "dist/index.d.ts 不是 @neut/ui 的类型入口，疑似被其他构建覆盖。",
  );
}

// 样式入口必须存在，且 package.json 必须把它导出（README 只用 @neut/ui/ui.css，
// 不再依赖 node_modules 的物理路径）。
if (!existsSync(uiCss)) {
  failures.push(
    '找不到 dist/ui.css；样式产物缺失，消费者无法 @import "@neut/ui/ui.css"',
  );
} else {
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  if (pkg.exports?.["./ui.css"] !== "./dist/ui.css") {
    failures.push(
      'package.json 的 exports 缺少 "./ui.css" → "./dist/ui.css"；README 的样式导入会失效。',
    );
  }
}

// SSR 产物必须与客户端产物一起发布：缺 dist/server 时 Node 条件会回退到
// 客户端入口，SSR 消费者会在 import 阶段直接触发 Client-only API。
const serverEntry = path.join(serverDir, "index.js");
if (!existsSync(serverEntry)) {
  failures.push("找不到 dist/server/index.js；build 必须同时生成 SSR 产物。");
} else if (!read(serverEntry).includes("./components/")) {
  failures.push(
    "dist/server/index.js 不是 @neut/ui 的服务端入口（没有 ./components/ 引用）。",
  );
}

// 单产物：不再生成 dist/dev；若它存在，说明构建又接回了 development 产物。
if (existsSync(devDir)) {
  failures.push(
    "发现 dist/dev：当前版本只发布单份生产产物，build 不应生成 dist/dev。",
  );
}

if (existsSync(devChecksModule)) {
  failures.push(
    "生产产物包含 dist/components/image/lib/dev-checks.js；开发期校验没有按环境裁掉。",
  );
}

if (existsSync(prodImageUtils)) {
  // production 产物里只能出现注释里的字样，不能有真实的 import 引用
  if (read(prodImageUtils).includes(`from "./lib/dev-checks.js"`)) {
    failures.push(
      "生产产物 dist/components/image/Image.utils.js 仍引用 dev-checks；诊断代码没有按环境裁剪。",
    );
  }
}

if (existsSync(imageEntry) && read(imageEntry).includes("trackImageForLcp")) {
  failures.push(
    "生产产物 dist/components/image/Image.js 仍引用 trackImageForLcp；开发期 LCP 追踪没有裁掉。",
  );
}

const pkgExports = JSON.parse(
  readFileSync(path.join(root, "package.json"), "utf8"),
).exports;
for (const key of [".", "./hooks", "./utils", "./components/*"]) {
  if (pkgExports?.[key]?.development !== undefined) {
    failures.push(
      `package.json 的 exports["${key}"].development 仍存在；单产物不应再暴露 development 条件。`,
    );
  }
}

const nodeTargets = {
  ".": "./dist/server/index.js",
  "./hooks": "./dist/server/hooks/index.js",
  "./utils": "./dist/server/utils/index.js",
  "./components/*": "./dist/server/components/*/index.js",
};
for (const [key, expected] of Object.entries(nodeTargets)) {
  if (pkgExports?.[key]?.node !== expected) {
    failures.push(
      `package.json 的 exports["${key}"].node 不是 ${expected}；Node/SSR 会回退到客户端入口。`,
    );
  }
}

if (failures.length > 0) {
  console.error("构建产物校验失败：");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(
  "构建产物校验通过：positioner 在包内 dist，根入口仍是 @neut/ui，客户端与 SSR 产物、exports 条件一致。",
);
