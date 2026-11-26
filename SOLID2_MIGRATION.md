# SolidJS 2.0 迁移计划

目标：把 `@neut/ui` 从 Solid 1.9 迁移到 Solid 2.0，保持全部现有门禁（`check`、`test:coverage`、`check:branches`、`build`、`check:build`）为绿后再合并。

当前状态：**进行中（WIP，不合并）**。分支 `feat/solid-2`。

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
- 不能只用 `tsc` 通过作为完成标准：编译器 transform、事件委托、SSR/hydration 和异步调度都是运行时契约。

## 当前分支验证

尚未达到合并条件：`tsc --noEmit` 仍有 1134 个错误，且 `classList` 在 Solid 2 下是编译错误。
