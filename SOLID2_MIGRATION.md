# SolidJS 2.0 迁移记录

目标：把 @neut/ui 从 Solid 1.9 迁移到 Solid 2.0，保持全部门禁（check、test:coverage、check:branches、build、check:build）为绿。

当前状态：**迁移已完成并合入 main**（2026-12-02）。本文保留迁移面、验证方式与已知后续项，不再作为“待合并”计划使用。

## 已完成

- solid-js 1.9 → 2.0.4，新增 @solidjs/web 2.0.4。
- 构建/测试插件：vite-plugin-solid → @solidjs/vite-plugin 3.0.1。
- 测试栈：@solidjs/testing-library → 1.0.0-rc.2。
- 路由：@solidjs/router → 2.0.1。
- @solidjs/web 接管 JSX 类型：tsconfig.json 的 jsxImportSource 已切换。
- 图标：lucide-solid（仅 Solid 1）→ @lucide/solid（Solid 2），已替换 34+ 个源码/示例导入。
- 移除不兼容的 solid-devtools（peer 仅支持 Solid 1）。
- classList 已从公开 API 移除；对象/数组形式合并进 class。

## 迁移面（历史记录）

- Solid 1 语法扫描：3265 条提示，其中 769 条需要人工决策。
- 工具链升级后 tsc --noEmit：1134 个错误。
- 关键计数（迁移时）：
  - splitProps：253 个文件 → Solid 2 omit（元组拆分为“选择值 + 剩余值”）。
  - mergeProps：69 个文件 → merge（undefined 覆盖语义不同）。
  - classList：397 个文件、489 处 JSX → class 的对象/数组形式。
  - createEffect：55 个文件，需要拆 compute/apply。
  - onMount：27 个文件 → onSettled，cleanup 改为返回函数。
  - Context.Provider：37 个文件 → Context value。
  - Dynamic：26 个文件 → dynamic() 工厂。
  - solid-js/web：41 个文件 → @solidjs/web。
  - solid-js/store：5 个文件 → solid-js，并迁移 produce 到 draft setter。
  - 448 个测试文件需要处理 staged writes / flush 时序。

## 迁移后的当前门禁（2026-12-02 实测）

- bun run check：通过（根 + positioner tsc、Biome）。
- bun run test:coverage：480 + 14 个测试文件，5,674 + 252 个测试通过；statements 99.84%、branches 98.21%、functions 100%、lines 99.98%。
- bun run check:branches：真实源码构造零遗漏（68 个编译器归因产物、37 个不可达放行、0 未分类）。
- bun run build：单份 production 产物；开发期诊断在构建时裁掉，不在生产执行。
  **SSR 产物**：build 生成 dist/server，exports 为每个入口提供 node 条件；check:build 校验产物形状并跑 SSR/hydration。
- 机械守卫：check:solid-apis（solid-js/web、solid-js/store、splitProps、mergeProps、onMount、Dynamic、classList、createTrackedEffect）、check-build-output 全部通过。
- SSR/hydration 已接入 check:build；vite.config.ssr.ts 生成 dist/server。
- dev playground：bunx tsc -p dev/tsconfig.json、vite build ./dev、静态/交互冒烟通过。
- Playwright 示例审计：59 个示例页 0 console error/warning、0 个长任务 ≥200ms、0 页加载 ≥2s。

## 已知后续项（不在本次迁移范围）

- 默认值语义：迁移期曾把多数 default* 改成 writable derived signal（createSignal(() => props.defaultX)），父组件改 default 会覆盖用户本地状态。2026-12-02 已改为 plain form 一次性初始化（createSignal(props.defaultX)），不使用 untrack；细节见 [AUDIT_REPORT.md](./AUDIT_REPORT.md) P1-01。
- SSR/hydration：已闭合；见 AUDIT_REPORT.md P0-01。
- signal/store 选型审计：见 [SOLID2_FOLLOWUPS.md](./SOLID2_FOLLOWUPS.md)。

## 后续计划

按 [AUDIT_REPORT.md](./AUDIT_REPORT.md) 的批次 0–4 推进；本文不再维护新的修复批次。
