import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import solidPlugin from "@solidjs/vite-plugin";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      // dev 下阻断 src/index.ts 对库样式的二次导入，避免与 dev/index.css 重复注入 Tailwind
      "~/styles/index.css": path.resolve(__dirname, "empty.css"),
      "~": path.resolve(__dirname, "../src"),
      "@neut/positioner": path.resolve(__dirname, "../packages/positioner/src"),
    },
  },
  plugins: [
    // 保留 Solid performance tracks，但不用 rich 模式（每个 span 生成
    // performance.measure），并只画 >=5ms 的运行；否则 data-table 这类
    // 组件密集页面的首次 rAF 挂载会被测量本身拖到 50ms+ 并触发浏览器告警。
    solidPlugin({ performanceTracks: { rich: false, minMs: 5 } }),
    tailwindcss(),
    {
      name: "Reaplace env variables",
      transform(code, id) {
        if (id.includes("node_modules")) {
          return code;
        }
        return code
          .replace(/process\.env\.SSR/g, "false")
          .replace(/process\.env\.DEV/g, "true")
          .replace(/process\.env\.PROD/g, "false")
          .replace(/process\.env\.NODE_ENV/g, '"development"')
          .replace(/import\.meta\.env\.SSR/g, "false")
          .replace(/import\.meta\.env\.DEV/g, "true")
          .replace(/import\.meta\.env\.PROD/g, "false")
          .replace(/import\.meta\.env\.NODE_ENV/g, '"development"');
      },
    },
  ],
  server: {
    port: 7789,
    strictPort: true,
  },
  build: {
    target: "esnext",
  },
});
