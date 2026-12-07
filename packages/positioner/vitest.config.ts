import path from "node:path";
import solidPlugin from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: import.meta.dirname,
  plugins: [solidPlugin()],
  resolve: {
    // 强制客户端条件导出：包根目录独立运行时默认条件会落到 solid-js 的 server build。
    conditions: ["browser", "development"],
    alias: {
      "~tests": path.resolve(import.meta.dirname, "./tests"),
      "@neut/positioner": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    coverage: {
      provider: "v8",
      reporter: ["json"],
      reportsDirectory: "coverage",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/index.ts", "src/**/index.ts", "src/types.ts"],
    },
    // 包根目录独立运行时，solid-js/@solidjs/web 会被当作外部依赖走 Node
    // 解析，从而选中 server 条件导出；inline 后由 Vite 按 browser 条件处理。
    server: {
      deps: {
        inline: [/solid-js/, /@solidjs\/web/, /@solidjs\/testing-library/],
      },
    },
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["tests/**/*.{test,spec}.ts"],
  },
});