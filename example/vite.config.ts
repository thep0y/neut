import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

// 示例直接消费仓库源码（而不是已发布产物），这样迁移期能立刻验证最新组件。
export default defineConfig({
  resolve: {
    alias: {
      "@neut/ui": path.resolve(import.meta.dirname, "../src/index.ts"),
    },
  },
  plugins: [solid(), tailwindcss()],
});
