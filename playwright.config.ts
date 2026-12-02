import process from "node:process";
import { defineConfig } from "@playwright/test";

/**
 * Playwright 基准环境：固定视口与单 worker，保证示例性能数据可比较。
 *
 * 默认用 vite build ./dev 的产物做 preview，避免 dev server 的按模块编译时间
 * 污染性能数字；需要排查 dev 诊断时设 E2E_DEV_SERVER=1。
 */
const useDevServer = process.env.E2E_DEV_SERVER === "1";
// 用独立端口，避免复用开发者本地的 7789 dev server（否则会混入按模块编译的耗时）
const port = process.env.E2E_PORT ?? "7792";
const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:" + port;
const manageServer = process.env.E2E_BASE_URL === undefined;

export default defineConfig({
  testDir: "./tests/playwright",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 10 * 60 * 1000,
  expect: { timeout: 5_000 },
  outputDir: "test-results/playwright",
  reporter: [
    ["list"],
    ["json", { outputFile: "test-results/playwright-results.json" }],
  ],
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  webServer: manageServer
    ? {
        command: useDevServer
          ? "bun run dev -- --host 127.0.0.1 --port " + port + " --strictPort"
          : "bunx vite build ./dev && bunx vite preview ./dev --host 127.0.0.1 --port " +
            port +
            " --strictPort",
        url: baseURL,
        reuseExistingServer: process.env.E2E_REUSE_SERVER === "1",
        timeout: 180_000,
        stdout: "pipe",
        stderr: "pipe",
      }
    : undefined,
});
