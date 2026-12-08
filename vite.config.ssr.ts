/**
 * SSR 产物配置暂缓（deferred）。
 *
 * 当前 @neut/ui 的 SSR 产物结构尚未整理完成，不作为发布特性：
 * - `bun run build` 不执行本配置，不生成 dist/server；
 * - package.json exports 不提供 node 条件；
 * - 本文件保留给后续修复 SSR 产物结构时使用，恢复前不要接入 build / check:build。
 */
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import solidPlugin from "@solidjs/vite-plugin";
import path from "node:path";
import { buildEntries, libraryAlias, repoRoot } from "./vite.shared";

const entries = buildEntries();

export default defineConfig({
  resolve: { alias: libraryAlias },
  plugins: [solidPlugin({ ssr: true }), tailwindcss()],
  ssr: {
    resolve: { conditions: ["solid", "node"] },
    // @lucide/solid 的默认 import 产物是客户端预编译版本（模块顶层 template()），
    // Node 直接 import 会崩；用它的 "solid" 源码条件 + noExternal 一起走服务端
    // transform 并内联进 dist/server，避免产物里残留 node_modules 相对路径。
    noExternal: ["@lucide/solid"],
  },
  build: {
    ssr: true,
    outDir: path.resolve(repoRoot, "dist/server"),
    emptyOutDir: false,
    target: "esnext",
    rolldownOptions: {
      input: entries,
      output: {
        preserveModules: true,
        preserveModulesRoot: "src",
        entryFileNames: "[name].js",
        chunkFileNames: "[name].js",
      },
    },
  },
});
