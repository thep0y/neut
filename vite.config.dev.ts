import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import solidPlugin from "@solidjs/vite-plugin";
import path from "node:path";
import {
  buildEntries,
  isLibraryExternal,
  libraryAlias,
  repoRoot,
} from "./vite.shared";

/**
 * development 条件构建（dist/dev）。
 *
 * 发布产物默认是 production 构建，`import.meta.env.DEV` 被静态替换为 false，
 * 所有开发期诊断（Image 的非法用法报错/警告、Button 缺少 aria-label 提醒、
 * logger.hot 等）都会被裁掉——这在 npm 消费场景下意味着消费者拿不到任何提示。
 *
 * 这里用 mode: "development" 保留诊断代码，产物通过 package.json 的
 * "development" export 条件提供；Vite/Webpack 在 dev 模式下会自动命中该条件。
 * 当前版本暂不构建 dist/server，SSR 产物结构修复后再恢复 node 条件。样式仍使用 dist/ui.css。
 */
export default defineConfig({
  mode: "development",
  // 库构建（lib mode）下 Vite 仍会按生产环境替换 import.meta.env；这里显式
  // 覆盖成开发态，确保诊断代码留在产物里（消费方 dev 构建命中 development 条件）。
  define: {
    "import.meta.env.DEV": "true",
    "import.meta.env.PROD": "false",
  },
  resolve: { alias: libraryAlias, conditions: ["solid"] },
  plugins: [solidPlugin({ ssr: true }), tailwindcss()],
  build: {
    sourcemap: true,
    target: "esnext",
    lib: {
      entry: buildEntries(),
      name: "@neut/ui",
      formats: ["es"],
    },
    rolldownOptions: {
      external: isLibraryExternal,
      output: {
        dir: path.resolve(repoRoot, "dist/dev"),
        entryFileNames: "[name].js",
        preserveModules: true,
        preserveModulesRoot: "src",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
      },
    },
  },
});
