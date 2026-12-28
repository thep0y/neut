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

## 迁移后的当前门禁（2026-12-08 实测）

- bunx tsc --noEmit、positioner tsc、Biome：通过。
- bun run test：470 个文件、5,597 个测试通过。
- bun run test:coverage：**通过**；positioner 253 测试；functions 100%、statements 99.84%、branches 98.51%、lines 99.98%。
- bun run check:branches：**通过**，根与 positioner 均 0 未分类缺口（1 条 deferred）。
- bun run check:docs：**通过**，60 个组件目录均已登记（空目录已清理）。
- bun run build / bun run check:build：通过，单份客户端产物；**SSR 产物暂缓**，build 不生成 dist/server，exports 不提供 node 条件。
- check:solid-apis（solid-js/web、solid-js/store、splitProps、mergeProps、onMount、Dynamic、classList、createTrackedEffect）通过。
- dev playground / Playwright 示例审计：2026-12-02 的历史快照，不作为当前门禁结论（见 E2E_EXAMPLE_AUDIT.md 文件头）。

## 默认值语义（已统一）

- 所有 `default*` 的初始化统一为 `untrack` 一次性快照（Calendar 的 `defaultMonth` / `defaultSelected` 也不再通过可写派生信号跟随）；`createSignal(() => props.default*)` 会让父级改 default 覆盖用户状态，已废弃该写法。策略见 [docs/architecture.md](./docs/architecture.md) §3，审计背景见 [AUDIT_REPORT.md](./AUDIT_REPORT.md) P1-06 与 §2 判据 11/12。
- 默认值策略不再列为待办；signal/store 选型仍待排期，见 [SOLID2_FOLLOWUPS.md](./SOLID2_FOLLOWUPS.md)。

## 已知后续项（不在本次迁移范围）

- SSR/hydration：**未闭合（明确暂缓）**；Tabs/Questionnaire 的首屏注册表问题见 AUDIT_REPORT.md P2-32，Toast 的模块级 store 见 P2-36。
- signal/store 选型审计：见 [SOLID2_FOLLOWUPS.md](./SOLID2_FOLLOWUPS.md)。

## 后续计划

按 [AUDIT_REPORT.md](./AUDIT_REPORT.md) 的批次 0–4 推进；本文不再维护新的修复批次。
