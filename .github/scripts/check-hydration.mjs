/**
 * SSR / hydration 检查暂缓：当前 build 不生成 dist/server，本脚本不接入 check:build。
 * 修复 SSR 产物结构后再恢复。
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "neut-hydration-"));
const htmlPath = path.join(tmpDir, "html.json");

try {
  execFileSync(
    process.execPath,
    [
      "--conditions=development",
      ".github/scripts/hydration-render.mjs",
      htmlPath,
    ],
    { cwd: root, stdio: "inherit" },
  );
  execFileSync(
    process.execPath,
    [
      "--conditions=browser",
      "--conditions=development",
      ".github/scripts/hydration-hydrate.mjs",
      htmlPath,
    ],
    { cwd: root, stdio: "inherit" },
  );
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
