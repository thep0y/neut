import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { expect, test, type CDPSession, type Page } from "@playwright/test";

/**
 * dev 示例的浏览器审计。
 *
 * 逐个打开 dev/routes.ts 中的页面，固定视口加载并滚动一遍，采集：
 * - 导航耗时、长任务、CLS、LCP；
 * - Chrome DevTools Protocol 的 JS heap / LayoutCount / RecalcStyleCount；
 * - console warning/error、未捕获异常、HTTP 4xx/5xx 资源。
 *
 * 结果写到 test-results/example-audit.json 与根目录 E2E_EXAMPLE_AUDIT.md。
 * 默认只分析不失败；E2E_STRICT=1 时把 console error、未捕获异常与失败请求
 * 作为 test 失败条件。
 */

interface RouteInfo {
  path: string;
  title: string;
}

interface ConsoleEntry {
  type: string;
  text: string;
  location: string;
}

interface PerfSnapshot {
  loadMs: number;
  domContentLoadedMs: number;
  responseEndMs: number;
  longTaskCount: number;
  longTaskMaxMs: number;
  longTaskTotalMs: number;
  cls: number;
  lcpMs: number;
  jsHeapBytes: number;
  layoutCount: number;
  recalcStyleCount: number;
  taskDurationMs: number;
  scriptDurationMs: number;
}

interface AuditRecord extends PerfSnapshot {
  path: string;
  title: string;
  wallMs: number;
  consoleWarnings: ConsoleEntry[];
  consoleErrors: ConsoleEntry[];
  pageErrors: string[];
  failedRequests: string[];
  notes: string[];
}

declare global {
  interface Window {
    __e2ePerf?: {
      longTasks: Array<{ startTime: number; duration: number }>;
      cls: number;
      lcp: number;
    };
  }
}

const routeSource = await readFile(
  path.join(process.cwd(), "dev/routes.ts"),
  "utf8",
);
const parsedRoutes: RouteInfo[] = [];
for (const match of routeSource.matchAll(
  /path:\s*"([^"]+)"[\s\S]*?title:\s*"([^"]+)"/g,
)) {
  parsedRoutes.push({ path: match[1]!, title: match[2]! });
}
const routes = [
  ...new Map(parsedRoutes.map((route) => [route.path, route])).values(),
];

const PERF_INIT_SCRIPT = () => {
  const perf = {
    longTasks: [] as Array<{ startTime: number; duration: number }>,
    cls: 0,
    lcp: 0,
  };
  window.__e2ePerf = perf;

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        perf.longTasks.push({
          startTime: entry.startTime,
          duration: entry.duration,
        });
      }
    }).observe({ type: "longtask", buffered: true });
  } catch {
    // 浏览器不支持 longtask 时保留空数组
  }

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & {
          value?: number;
          hadRecentInput?: boolean;
        };
        if (!shift.hadRecentInput) perf.cls += shift.value ?? 0;
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch {
    // 忽略不支持的浏览器
  }

  try {
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries.at(-1);
      if (last) perf.lcp = last.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  } catch {
    // 忽略不支持的浏览器
  }
};

function metricMap(metrics: Array<{ name: string; value: number }>) {
  return new Map(metrics.map((metric) => [metric.name, metric.value]));
}

async function getPerformanceMetrics(session: CDPSession) {
  const result = (await session.send("Performance.getMetrics")) as {
    metrics?: Array<{ name: string; value: number }>;
  };
  return metricMap(result.metrics ?? []);
}

async function moveThroughPage(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(400, Math.floor(window.innerHeight * 0.8));
    const height = document.documentElement.scrollHeight;
    let steps = 0;
    for (let y = 0; y < height && steps < 30; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) =>
        requestAnimationFrame(() => setTimeout(resolve, 40)),
      );
      steps += 1;
    }
    window.scrollTo(0, 0);
    await new Promise((resolve) =>
      requestAnimationFrame(() => setTimeout(resolve, 80)),
    );
  });
}

function consoleLines(entries: ConsoleEntry[]) {
  return entries
    .map(
      (entry) =>
        "- [" + entry.type + "] " + entry.text + " (" + entry.location + ")",
    )
    .join("\n");
}

async function writeReports(records: AuditRecord[]) {
  await mkdir("test-results", { recursive: true });
  await writeFile(
    "test-results/example-audit.json",
    JSON.stringify(
      { generatedAt: new Date().toISOString(), routes: records },
      null,
      2,
    ),
  );

  const tableRows = records.map((record) => {
    const hasError =
      record.consoleErrors.length > 0 ||
      record.pageErrors.length > 0 ||
      record.failedRequests.length > 0;
    const suspicious =
      record.consoleWarnings.length > 0 ||
      record.longTaskMaxMs >= 200 ||
      record.cls >= 0.1 ||
      record.lcpMs >= 2500 ||
      record.loadMs >= 2000;
    const status = hasError ? "❌" : suspicious ? "⚠️" : "✅";
    return (
      "| [" +
      record.title +
      "](" +
      record.path +
      ") | " +
      record.loadMs.toFixed(0) +
      "ms | " +
      record.longTaskCount +
      " / " +
      record.longTaskMaxMs.toFixed(0) +
      "ms | " +
      record.cls.toFixed(3) +
      " | " +
      (record.lcpMs > 0 ? record.lcpMs.toFixed(0) + "ms" : "-") +
      " | " +
      (record.jsHeapBytes / 1024 / 1024).toFixed(1) +
      "MB | " +
      record.layoutCount +
      " / " +
      record.recalcStyleCount +
      " | " +
      record.consoleWarnings.length +
      " | " +
      record.consoleErrors.length +
      " | " +
      status +
      " |"
    );
  });

  const detailLines: string[] = [];
  for (const record of records) {
    const hasDetail =
      record.consoleWarnings.length > 0 ||
      record.consoleErrors.length > 0 ||
      record.pageErrors.length > 0 ||
      record.failedRequests.length > 0 ||
      record.notes.length > 0;
    if (!hasDetail) continue;
    detailLines.push(
      "### " + record.title + "（" + record.path + "）",
      "",
      "- console warnings: " + record.consoleWarnings.length,
      "- console errors: " + record.consoleErrors.length,
      "- page errors: " + (record.pageErrors.join("；") || "无"),
      "- failed requests: " + (record.failedRequests.join("；") || "无"),
      "- notes: " + (record.notes.join("；") || "无"),
      "",
      "<details>",
      "<summary>console 输出</summary>",
      "",
      "<pre>",
      consoleLines([...record.consoleWarnings, ...record.consoleErrors]) ||
        "(无)",
      "</pre>",
      "",
      "</details>",
      "",
    );
  }

  const summary = {
    total: records.length,
    ok: records.filter(
      (record) =>
        record.consoleErrors.length === 0 &&
        record.pageErrors.length === 0 &&
        record.failedRequests.length === 0,
    ).length,
    errors: records.filter((record) => record.consoleErrors.length > 0).length,
    warnings: records.filter((record) => record.consoleWarnings.length > 0)
      .length,
    longTasks: records.filter((record) => record.longTaskMaxMs >= 200).length,
    slow: records.filter((record) => record.loadMs >= 2000).length,
  };

  const markdownLines = [
    "# dev 示例浏览器审计",
    "",
    "生成时间：" + new Date().toISOString() + "  ",
    "视口：1440×900，Chromium headless，单 worker，逐页加载后滚动一遍。",
    "",
    "## 汇总",
    "",
    "- 页面：" + summary.total,
    "- 无 console error：" + summary.ok + "/" + summary.total,
    "- 有 console error：" + summary.errors,
    "- 有 console warning：" + summary.warnings,
    "- 单次长任务 ≥200ms：" + summary.longTasks,
    "- 加载耗时 ≥2s：" + summary.slow,
    "",
    "状态含义：✅ 无错误且无明显性能信号；⚠️ 有 warning 或长任务/CLS/LCP/加载耗时偏高；❌ 有 console error、未捕获异常或失败请求。",
    "",
    "## 逐页结果",
    "",
    "| 页面 | Load | Long tasks (n / max) | CLS | LCP | JS heap | Layout/样式重算 | 警告 | 错误 | 状态 |",
    "| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |",
    tableRows.join("\n"),
    "",
    "## 明细",
    "",
    detailLines.join("\n") ||
      "本次没有 console warning/error、未捕获异常或失败请求。",
    "",
    "> 原始数据：<code>test-results/example-audit.json</code>（本地生成，不提交）。",
    "> 用 <code>bun run test:e2e:strict</code> 把 console error / 未捕获异常 / 失败请求作为失败。",
    "",
  ];
  await writeFile("E2E_EXAMPLE_AUDIT.md", markdownLines.join("\n"));
}

test("审计所有 dev 示例的警告、错误与性能", async ({ browser }) => {
  const records: AuditRecord[] = [];
  const context = await browser.newContext();
  await context.addInitScript(PERF_INIT_SCRIPT);

  try {
    for (const route of routes) {
      const page = await context.newPage();
      const consoleWarnings: ConsoleEntry[] = [];
      const consoleErrors: ConsoleEntry[] = [];
      const pageErrors: string[] = [];
      const failedRequests: string[] = [];
      const notes: string[] = [];

      page.on("console", (message) => {
        const type = message.type();
        if (type !== "warning" && type !== "error") return;
        const location = message.location();
        const entry = {
          type,
          text: message.text(),
          location:
            location.url +
            ":" +
            (location.lineNumber ?? 0) +
            ":" +
            (location.columnNumber ?? 0),
        };
        if (type === "error") consoleErrors.push(entry);
        else consoleWarnings.push(entry);
      });
      page.on("pageerror", (error) => pageErrors.push(error.message));
      page.on("requestfailed", (request) => {
        failedRequests.push(
          request.method() +
            " " +
            request.url() +
            " (" +
            (request.failure()?.errorText ?? "failed") +
            ")",
        );
      });
      page.on("response", (response) => {
        if (response.status() >= 400) {
          failedRequests.push(
            "HTTP " + response.status() + " " + response.url(),
          );
        }
      });

      let wallMs = 0;
      let before = new Map<string, number>();
      let after = new Map<string, number>();
      let session: CDPSession | undefined;
      try {
        session = await page.context().newCDPSession(page);
        await session.send("Performance.enable");
        before = await getPerformanceMetrics(session);
        const startedAt = Date.now();
        await page.goto(route.path, { waitUntil: "load" });
        try {
          await page.waitForFunction(
            () => !document.querySelector('[data-slot="page-fallback"]'),
            undefined,
            { timeout: 15_000 },
          );
        } catch {
          notes.push("页面 fallback 在 15s 内未消失");
        }
        await page.waitForTimeout(350);
        await moveThroughPage(page);
        wallMs = Date.now() - startedAt;
        after = await getPerformanceMetrics(session);
      } catch (error) {
        notes.push(
          "导航失败：" +
            (error instanceof Error ? error.message : String(error)),
        );
      }

      const perf = (await page.evaluate(() => {
        const navigation = performance.getEntriesByType("navigation")[0] as
          | PerformanceNavigationTiming
          | undefined;
        const observed = window.__e2ePerf ?? {
          longTasks: [],
          cls: 0,
          lcp: 0,
        };
        return {
          loadMs: navigation?.loadEventEnd ?? 0,
          domContentLoadedMs: navigation?.domContentLoadedEventEnd ?? 0,
          responseEndMs: navigation?.responseEnd ?? 0,
          longTasks: observed.longTasks,
          cls: observed.cls,
          lcp: observed.lcp,
        };
      })) as {
        loadMs: number;
        domContentLoadedMs: number;
        responseEndMs: number;
        longTasks: Array<{ duration: number }>;
        cls: number;
        lcp: number;
      };

      const diff = (name: string) =>
        Math.max(0, (after.get(name) ?? 0) - (before.get(name) ?? 0));
      const longTaskTotal = perf.longTasks.reduce(
        (sum, task) => sum + task.duration,
        0,
      );
      const longTaskMax = perf.longTasks.reduce(
        (max, task) => Math.max(max, task.duration),
        0,
      );

      records.push({
        path: route.path,
        title: route.title,
        wallMs,
        loadMs: perf.loadMs,
        domContentLoadedMs: perf.domContentLoadedMs,
        responseEndMs: perf.responseEndMs,
        longTaskCount: perf.longTasks.length,
        longTaskMaxMs: longTaskMax,
        longTaskTotalMs: longTaskTotal,
        cls: perf.cls,
        lcpMs: perf.lcp,
        jsHeapBytes: after.get("JSHeapUsedSize") ?? 0,
        layoutCount: diff("LayoutCount"),
        recalcStyleCount: diff("RecalcStyleCount"),
        taskDurationMs: diff("TaskDuration") * 1000,
        scriptDurationMs: diff("ScriptDuration") * 1000,
        consoleWarnings,
        consoleErrors,
        pageErrors,
        failedRequests,
        notes,
      });

      await session?.detach();
      await page.close();
    }
  } finally {
    await context.close();
    await writeReports(records);
  }

  if (process.env.E2E_STRICT === "1") {
    const failures = records.filter(
      (record) =>
        record.consoleErrors.length > 0 ||
        record.pageErrors.length > 0 ||
        record.failedRequests.length > 0,
    );
    expect(
      failures.map(
        (record) =>
          record.path +
          ": " +
          (consoleLines(record.consoleErrors) || "failed requests"),
      ),
    ).toEqual([]);
  }
});
