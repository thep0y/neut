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
} from "./vite.shared";

const entries = buildEntries();

export default defineConfig({
  resolve: { alias: libraryAlias, conditions: ["solid"] },
  plugins: [
    solidPlugin({ ssr: true }),
    tailwindcss(),
    dts({
      entryRoot: "src",
      // 测试用例在 tests/ 下。tsconfig 的 include 含 tests（为了让 tsc 检查测试），
      // 而 unplugin-dts 会按 tsconfig 的文件列表生成声明，所以这里必须显式排除，
      // 否则会把 tests/**/*.d.ts 一起发布出去（src/** 的排除保留为兜底）。
      exclude: [
        "tests/**",
        "src/**/*.test.ts",
        "src/**/*.test.tsx",
        "src/**/*.spec.ts",
        "src/**/*.spec.tsx",
      ],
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
        dir: path.resolve(repoRoot, "dist"),
        entryFileNames: "[name].js",
        preserveModules: true,
        preserveModulesRoot: "src",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
      },
    },
  },
});
