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
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const distDir = path.join(root, "dist");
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

if (!existsSync(uiEntry)) {
  failures.push("找不到 dist/index.js；@neut/ui 根入口缺失。");
} else {
  const entry = read(uiEntry);
  if (!entry.includes("./components/")) {
    failures.push(
      "dist/index.js 不是 @neut/ui 的入口（没有 ./components/ 引用），疑似被 positioner 覆盖。",
    );
  }
}

if (!existsSync(uiTypes)) {
  failures.push("找不到 dist/index.d.ts；@neut/ui 类型入口缺失。");
} else if (!read(uiTypes).includes("./components/accordion")) {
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

// SSR 产物暂缓：当前 build 不生成 dist/server；若根 dist 里出现该目录，
// 说明构建脚本被改回了 SSR 流程，直接失败，避免发布结构不正确的服务端产物。
if (existsSync(serverDir)) {
  failures.push(
    "发现 dist/server：当前版本暂不打包 SSR 产物，build 不应生成 dist/server。",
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

// ---- peer 依赖不得进入产物 ----
// @lucide/solid 等 peerDependency 必须保持 external：一旦内联，preserveModules 会把
// 依赖以 dist/node_modules/.bun/<pkg>@<ver>_<hash>/… 的物理路径写进 import，
// 产物既绑定本机 bun 虚拟仓哈希，又在发布包里塞进第二份实现，还绕过了
// 依赖自身的 exports 条件（例如 @lucide/solid 的 "solid" 源码条件）。
const distNodeModules = path.join(root, "dist/node_modules");
if (existsSync(distNodeModules)) {
  failures.push(
    "dist/node_modules 存在：依赖被打进产物了，peer 依赖必须保持 external。",
  );
}

/** 递归收集 dist 下的 .js 产物，检查是否出现 node_modules 物理路径引用 */
function collectBuiltJs(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules") continue;
      out.push(...collectBuiltJs(full));
    } else if (entry.name.endsWith(".js")) {
      out.push(full);
    }
  }
  return out;
}

/** 递归收集 dist 下的声明文件 */
function collectBuiltDts(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectBuiltDts(full));
    } else if (entry.name.endsWith(".d.ts")) {
      out.push(full);
    }
  }
  return out;
}

for (const file of collectBuiltJs(path.join(root, "dist"))) {
  const source = read(file);
  if (source.includes("node_modules/")) {
    failures.push(
      `${path.relative(root, file)} 引用了 node_modules 物理路径；依赖被打进产物了，必须保持 external。`,
    );
  }
}

// ---- 声明文件不得泄漏源码布局路径或根配置文件 ----
// 发布包只包含 dist；任何从 dist/**/*.d.ts 出发落到 dist 外的相对引用，在消费者
// 安装后都解析不到（例如曾出现 ../../packages/positioner/src）。
const relativeSpecifierRE = /["'](\.\.?\/[^"']+)["']/g;
for (const file of collectBuiltDts(distDir)) {
  const source = read(file);
  for (const match of source.matchAll(relativeSpecifierRE)) {
    const specifier = match[1];
    const resolved = path.resolve(path.dirname(file), specifier);
    const insideDist = path.relative(distDir, resolved);
    if (insideDist.startsWith("..") || path.isAbsolute(insideDist)) {
      failures.push(
        `${path.relative(root, file)} 的声明引用越出 dist：${specifier}`,
      );
    }
  }
}

const leakedConfigDeclarations = [
  "dist/vite.config.d.ts",
  "dist/vite.config.ssr.d.ts",
  "dist/vite.shared.d.ts",
  "dist/vitest.config.d.ts",
  "dist/vitest.setup.d.ts",
  "dist/playwright.config.d.ts",
  "dist/packages/positioner/vite.config.d.ts",
  "dist/packages/positioner/vitest.config.d.ts",
  "dist/packages/positioner/vitest.setup.d.ts",
];
for (const file of leakedConfigDeclarations) {
  if (existsSync(path.join(root, file))) {
    failures.push(
      `${file} 泄漏了构建/测试配置的声明文件，应限制 dts include。`,
    );
  }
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

if (failures.length > 0) {
  console.error("构建产物校验失败：");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(
  "构建产物校验通过：positioner 在包内 dist，根入口仍是 @neut/ui，单份生产产物与 exports 条件一致；SSR 产物按计划暂缓。",
);
