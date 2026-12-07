/**
 * SSR 产物配置。
 *
 * `bun run build` 先构建客户端产物，再执行本配置生成 dist/server；
 * package.json 为每个公开入口提供 node 条件，`check:build` 会跑
 * check-ssr / check-hydration 验证服务端渲染与水合。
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
