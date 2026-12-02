# SolidJS 2.0 迁移计划

目标：把 `@neut/ui` 从 Solid 1.9 迁移到 Solid 2.0，保持全部现有门禁（`check`、`test:coverage`、`check:branches`、`build`、`check:build`）为绿后再合并。

当前状态：**迁移已完成，待合并**。分支 `feat/solid-2-native`。

## 已完成

- `solid-js` 1.9 → 2.0.4，新增 `@solidjs/web` 2.0.4。
- 构建/测试插件：`vite-plugin-solid` → `@solidjs/vite-plugin` 3.0.1。
- 测试栈：`@solidjs/testing-library` → 1.0.0-rc.2。
- 路由：`@solidjs/router` → 2.0.1。
- `@solidjs/web` 接管 JSX 类型：`tsconfig.json` 的 `jsxImportSource` 已切换。
- 图标：`lucide-solid`（仅 Solid 1）→ `@lucide/solid`（Solid 2），已替换 34+ 个源码/示例导入。
- 移除不兼容的 `solid-devtools`（peer 仅支持 Solid 1）。

## 迁移面（工具扫描 + tsc 实测）

- Solid 1 语法扫描：3265 条提示，其中 769 条需要人工决策。
- 工具链升级后 `tsc --noEmit`：1134 个错误。
- 关键计数：
  - `splitProps`：253 个文件 → Solid 2 `omit`（元组拆分为“选择值 + 剩余值”）。
  - `mergeProps`：69 个文件 → `merge`（`undefined` 覆盖语义不同）。
  - `classList`：397 个文件、489 处 JSX → `class` 的对象/数组形式（Solid 2 对原生元素直接编译报错）。
  - `createEffect`：55 个文件，需要拆 compute/apply。
  - `onMount`：27 个文件 → `onSettled`，cleanup 改为返回函数。
  - `Context.Provider`：37 个文件 → `<Context value={...}>`。
  - `Dynamic`：26 个文件 → `dynamic()` 工厂。
  - `solid-js/web`：41 个文件 → `@solidjs/web`。
  - `solid-js/store`：5 个文件 → `solid-js`，并迁移 `produce` 到 draft setter。
  - 448 个测试文件需要处理 staged writes / `flush` 时序。

## 分阶段执行

1. **类型与导入边界**：`@solidjs/web`、store 导入、`ValidComponent`/JSX 类型、`Dynamic`。
2. **Props 迁移**：`splitProps` → `omit`，`mergeProps` → `merge`，保留 `classList` 公开 prop 但输出改 `class` 数组。
3. **响应式与生命周期**：`createEffect` 拆分、`onMount` → `onSettled`、cleanup 返回值、`produce` 移除。
4. **Context / 控制流 / JSX**：`Context.Provider`、`classList`、`Dynamic`、`For keyed`。
5. **测试**：显式 `flush`、Testing Library 1.0 API、jsdom/browser 条件。
6. **门禁**：逐项跑 `check`、`test:coverage`、`check:branches`、`build`、`check:build`，最后整体回归。

## 风险

- 这是破坏性升级：`classList` 等公开 API 与 Solid 2 不兼容，不能作为普通 patch 发布。
- 第三方生态（图标、devtools、router、testing-library）版本必须与 Solid 2 成组升级；`lucide-solid` 必须换成 `@lucide/solid`。
- 不能只用 `tsc` 通过作为完成标准：编译器 transform、事件委托和异步调度都是运行时契约；
  SSR/hydration 当前暂缓，恢复时必须另行补齐产物结构与回归。

## 当前分支验证

迁移已完成，达到合并条件（截至本分支最后一次全量门禁）：

- `bun run check`：通过（根 + positioner `tsc`、Biome）。
- `bun run test:coverage`：组件库全量测试 + positioner 239 tests 通过。
- `bun run check:branches`：真实源码构造零遗漏（无未分类缺口）。
- `bun run build`：单份 production 产物；开发期诊断在构建时裁掉，不在生产执行。
  **SSR 产物暂缓**，当前不生成 `dist/server`、`exports` 不提供 `node` 条件；
  `bun run check:build` 校验单份产物。
- 机械守卫：`check:solid-apis`（`solid-js/web` / `solid-js/store` / `splitProps` / `mergeProps` /
  `onMount` / `<Dynamic>` / `classList=` / `createTrackedEffect`）、`check-build-output` 全部通过。
- SSR/hydration 脚本与 `vite.config.ssr.ts` 保留但暂不执行；修复 SSR 产物结构后再恢复。
- dev playground：`bunx tsc -p dev/tsconfig.json`、`vite build ./dev`、静态/交互冒烟通过。
- Playwright 示例审计：59 个示例页 0 console error/warning、0 个长任务 ≥200ms、0 页加载 ≥2s。
- Solid 2 反应式收尾：默认值统一用 writable derived signal；`usePresence` 初始状态不再快照
  `visible`，避免用 `untrack` 掩盖 `STRICT_READ_UNTRACKED`。
- 分支历史：`feat/solid-2-native` 已累计 400+ 个提交（含本迁移相关的实现 / 测试 / 文档）。

`classList` 已从公开 API 移除（Solid 2 不再支持原生 `classList` 属性，对象/数组形式合并进 `class`）。

## 后续计划

State 原语（signal / store）选型审计属于后续版本计划，不阻塞本次迁移：
[SOLID2_FOLLOWUPS.md](./SOLID2_FOLLOWUPS.md)。

