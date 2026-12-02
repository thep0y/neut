# 浏览器示例审计（Playwright）

用于在真实 Chromium 中逐个打开 dev 示例，采集性能、console warning/error、未捕获异常与失败资源。
这是对 jsdom 单测的补充：jsdom 不跑布局、不跑真实 CSS 动画，也不会有浏览器的长任务与布局抖动。

## 安装

首次运行需要安装 Playwright 的 Chromium（约 300MB，缓存在用户目录，不进仓库）：

```bash
bun run test:e2e:install
```

依赖只有 `@playwright/test`，不引入其它浏览器运行时。

## 运行

```bash
bun run test:e2e          # bundled preview，分析全部示例；有 error 也只写报告
bun run test:e2e:strict   # 同上，但 console error / 未捕获异常 / 失败请求会让 test 失败
bun run test:e2e:dev      # 用 Vite dev server，保留按模块编译与 HMR 诊断
```

默认会先 `vite build ./dev`，再用 `vite preview` 在 127.0.0.1:7792 启动，避免 dev server 的按模块编译时间污染性能数字。
需要看 dev server 的诊断时用 `E2E_DEV_SERVER=1`。已有 7792 服务时可用 `E2E_REUSE_SERVER=1` 复用。
也可以指定外部地址：

```bash
E2E_BASE_URL=http://127.0.0.1:7792 bun run test:e2e
```

## 输出

- `E2E_EXAMPLE_AUDIT.md`：提交到仓库的汇总报告（每页一行 + 明细）。
- `test-results/example-audit.json`：原始数据，本地生成，不提交。
- `test-results/playwright-results.json` / `playwright-report/`：Playwright 自身报告。

## 指标

每个页面固定 1440×900、单 worker、Chromium headless：

- Navigation Timing：`loadEventEnd`、`DOMContentLoaded`、`responseEnd`；
- `longtask`：数量、最大时长、总时长（滚动一遍页面期间）；
- `layout-shift` 累计 CLS；`largest-contentful-paint` 的 LCP；
- CDP `Performance.getMetrics`：JS heap、LayoutCount、RecalcStyleCount、
  TaskDuration、ScriptDuration（取页面生命周期内增量）；
- console warning/error、pageerror、HTTP 4xx/5xx 与 requestfailed。

状态：✅ 无错误且无明显性能信号；⚠️ 有 warning，或长任务总时长 ≥200ms、CLS ≥0.1、
LCP ≥2.5s、Load ≥2s；❌ 有 console error、未捕获异常或失败请求。

## 说明

- 报告只用于发现趋势和回归，不设置硬性性能预算；浏览器/机器差异会影响绝对数值。
- 默认判定不因 warning 失败；需要强约束时用 `test:e2e:strict`。
- 滚动页面会触发离屏组件与 IntersectionObserver 路径，因此长任务包含滚动期间的测量成本。
- dev 的 `SectionBlock` 现在每帧只实例化一个区块：路由切换不会把所有示例塞进同一个长任务；
  审计的滚动步骤会等待这些区块陆续挂载。
