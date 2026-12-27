import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import solidPlugin from "@solidjs/vite-plugin";
import dts from "unplugin-dts/vite";
import path from "node:path";
import {
  buildEntries,
  isLibraryExternal,
  libraryAlias,
  repoRoot,
  rewritePositionerDtsSpecifiers,
} from "./vite.shared";

const entries = buildEntries();
const outDir = path.resolve(repoRoot, "dist");

export default defineConfig({
  resolve: { alias: libraryAlias, conditions: ["solid"] },
  plugins: [
    solidPlugin({ ssr: true }),
    tailwindcss(),
    dts({
      entryRoot: "src",
      // tsconfig 的 include 还包含 tests、根配置文件与 packages/positioner/tests；
      // 这里只生成真正会发布的源码声明，避免把测试或 vite/vitest 配置带进 dist。
      include: ["src", "packages/positioner/src"],
      exclude: [
        "tests/**",
        "src/**/*.test.ts",
        "src/**/*.test.tsx",
        "src/**/*.spec.ts",
        "src/**/*.spec.tsx",
      ],
      // positioner 在 dist 内以 packages/positioner/src 落盘；把声明中按源码
      // 布局生成的 ../../packages/... 路径改写到包内，保证仅含 dist 的发布包可解析。
      beforeWriteFile(filePath, content) {
        if (filePath.endsWith(".map")) return;
        return {
          filePath,
          content: rewritePositionerDtsSpecifiers(filePath, content, outDir),
        };
      },
      // unplugin-dts 默认只打印声明错误，不会让 build 失败；这里把诊断提升为
      // 构建错误，避免 TS4058 这类"d.ts 没生成但 build 仍然绿"的问题再次漏掉。
      afterDiagnostic(diagnostics) {
        const errors = diagnostics.filter(
          (diagnostic) => diagnostic.category === 1,
        );
        if (errors.length > 0) {
          throw new Error(
            `声明文件生成失败：发现 ${errors.length} 个 TypeScript 错误`,
          );
        }
      },
    }),
  ],
  server: {
    port: 7789,
    strictPort: true,
  },
  build: {
    sourcemap: true,
    target: "esnext",
    lib: {
      // entry: [path.resolve(import.meta.dirname, "src/index.ts")],
      entry: entries,
      name: "@neut/ui",
      formats: ["es"],
    },
    rolldownOptions: {
      external: isLibraryExternal,
      output: {
        // 绝对路径：rolldown 的 output.dir 按 process.cwd() 解析，不能假设
        // 构建总是从仓库根启动（positioner 曾因此把 JS 写进根 dist）。
        dir: outDir,
        entryFileNames: "[name].js",
        preserveModules: true,
        preserveModulesRoot: "src",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
      },
    },
  },
});
