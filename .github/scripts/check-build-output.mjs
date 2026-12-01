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
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../..");
const positionerEntry = path.join(root, "packages/positioner/dist/index.js");
const uiEntry = path.join(root, "dist/index.js");
const uiTypes = path.join(root, "dist/index.d.ts");
const uiCss = path.join(root, "dist/ui.css");
const serverEntry = path.join(root, "dist/server/index.js");
const serverButton = path.join(root, "dist/server/components/button/index.js");
const devEntry = path.join(root, "dist/dev/index.js");
const devImageUtils = path.join(
  root,
  "dist/dev/components/image/Image.utils.js",
);
const devImageChecks = path.join(
  root,
  "dist/dev/components/image/lib/dev-checks.js",
);
const prodImageUtils = path.join(root, "dist/components/image/Image.utils.js");
const requireServer = process.env.REQUIRE_SERVER_BUILD === "1";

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

if (!existsSync(serverEntry)) {
  if (requireServer) {
    failures.push(
      "找不到 dist/server/index.js；SSR 构建缺失，Node/SSR import 仍会加载客户端产物。",
    );
  }
} else {
  if (!existsSync(serverButton)) {
    failures.push(
      "dist/server/components/button/index.js 缺失；SSR 子路径入口不完整。",
    );
  }

  const probe = spawnSync(
    process.execPath,
    [
      "-e",
      `import(${JSON.stringify(pathToFileURL(serverEntry).href)}).catch((error) => { console.error(error); process.exit(1); })`,
    ],
    { cwd: root, encoding: "utf8" },
  );
  if (probe.status !== 0) {
    failures.push(
      `dist/server/index.js 无法在 Node 中 import：${(probe.stderr || probe.stdout).trim()}`,
    );
  }
}

// —— development 条件构建 ——
// 发布产物的 client 构建是 production，诊断代码会被裁掉；消费者在 dev 模式
// （Vite/Webpack 的 development condition）应命中 dist/dev，从而拿到警告。
if (!existsSync(devEntry)) {
  failures.push(
    "找不到 dist/dev/index.js；development 条件的 dev 构建缺失，消费者 dev 模式拿不到诊断。",
  );
} else {
  if (!existsSync(devImageChecks) || !existsSync(devImageUtils)) {
    failures.push(
      "dist/dev 缺少 Image 的开发期校验模块；dev 构建可能被当成 production 裁剪了。",
    );
  } else if (!read(devImageUtils).includes("./lib/dev-checks.js")) {
    failures.push(
      "dist/dev/components/image/Image.utils.js 没有引用 dev-checks，开发期校验未保留。",
    );
  }
}

if (existsSync(prodImageUtils)) {
  // production 产物里只能出现注释里的字样，不能有真实的 import 引用
  if (read(prodImageUtils).includes(`from "./lib/dev-checks.js"`)) {
    failures.push(
      "生产产物 dist/components/image/Image.utils.js 仍引用 dev-checks；诊断代码没有按环境裁剪。",
    );
  }
}

const devExports = JSON.parse(
  readFileSync(path.join(root, "package.json"), "utf8"),
).exports;
for (const key of [".", "./hooks", "./utils", "./components/*"]) {
  const target = devExports?.[key]?.development;
  if (!target?.startsWith("./dist/dev/")) {
    failures.push(
      `package.json 的 exports["${key}"].development 缺失或未指向 dist/dev（当前：${target}）。`,
    );
  }
}

if (failures.length > 0) {
  console.error("构建产物校验失败：");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(
  "构建产物校验通过：positioner 在包内 dist，根入口仍是 @neut/ui，SSR 入口可在 Node 中 import，client/SSR/dev 三份产物与 exports 条件一致。",
);
