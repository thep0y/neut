# AGENTS.md

面向在本仓库中工作的 AI 编码代理的说明。人类贡献者同样适用。

## 项目是什么

`@neut/ui` 是 **shadcn/ui 的 SolidJS 重实现**：组件全部从零手写，**不依赖任何上游组件库运行时**
（没有 `@radix-ui`、`@base-ui`、`kobalte` 等）。有两个并行的对齐目标：

- **API 语义对齐 Base UI**（`@base-ui/react`）：受控/非受控、`onXxxChange` 事件详情、
  `data-*` 状态属性、ARIA 角色。
- **使用方式对齐 shadcn/ui**：相同的组件名与组合方式、`data-slot` 命名、Tailwind 类名。

组件源码本身就是交付物：使用者可以整目录拷贝 `src/components/<name>/`，或安装 `@neut/ui`。

## 环境与命令

包管理器是 **bun**（见 `bun.lock`）。**所有命令一律用 `bun` / `bunx`，禁止 `npx` / `npm` /
`yarn` / `pnpm`**。

| 命令                     | 用途                                                            |
| ------------------------ | --------------------------------------------------------------- |
| `bun install`            | 安装依赖                                                        |
| `bun run dev`            | 启动 dev playground（等价 `vite ./dev`，端口 **7789**）         |
| `bun run build`          | 构建组件库到 `dist/`（含 `.d.ts`）                              |
| `bun run serve`          | 预览构建产物                                                    |
| `bun run check`          | 根项目 + positioner 的 `tsc` 与 Biome，提交前必须通过 |
| `bun run test`           | 跑单元测试（vitest）                                            |
| `bun run test:affected`  | 只跑受改动影响的测试（快速反馈，不校验覆盖率）                  |
| `bun run test:coverage`  | 跑组件库 + positioner 全量测试并校验百分比地板（见 `TESTING.md` §1.1） |
| `bun run test:positioner` | 单独跑 `packages/positioner` 的测试                          |
| `bun run build:positioner` | 单独构建 `packages/positioner`                               |
| `bun run check:branches` | 精确覆盖率门禁：不允许任何一条真实未覆盖缺口（提交前必须通过）  |

注意事项：

- **不要用 `npx`**：`npx biome` 会解析到 npm 上同名的无关包 `biome`（不是 Biome 本体），
  `check --write` 会静默跳过、漏掉 lint/a11y 报错。仓库 Biome 是 devDependency
  （`@biomejs/biome@2.6.4`），直接用 `bun run check` 或 `./node_modules/.bin/biome`。
- 不要在本地或 CI 额外安装全局 Biome：版本会和 `package.json` 里的不一致，
  格式化结果随之漂移。
- 只做快速类型检查：`bunx tsc --noEmit`。
- 已知噪声：`lucide-solid@1.47` 的类型声明引用了未安装的 `@lucide/shared/types`，会报
  `TS2307`（位于 `node_modules` 内，与本仓库源码无关）。过滤掉它再判断是否有自己引入的错误。
- 单元测试栈是 **vitest + jsdom + `@solidjs/testing-library`**（配置见 `vitest.config.ts`、
  `vitest.setup.ts`）。**写测试前必须先读 [`TESTING.md`](./TESTING.md)**——它规定了
  两层覆盖率门禁、必测场景清单，以及禁止"为过测试而改实现 / 把实现抄进测试 /
  空洞断言 / 快照替代行为测试"等作弊行为的硬性条款。`dev/` playground 仍是交互的手动验证面。

## 分支与提交

- `main` 是唯一的长期分支，也是发布分支。**所有改动都从最新的 `main` 切出功能分支**，PR 一律合回 `main`。
- **禁止直接向 `main` 提交或推送**。`dev` 是历史遗留的集成分支，后续会删除，不再接受新提交。
- 一个分支只做一件事：

| 前缀        | 用途             | 示例                          |
| ----------- | ---------------- | ----------------------------- |
| `feat/`     | 新功能           | `feat/toast-variants`         |
| `fix/`      | 缺陷修复         | `fix/toggle-group-test-types` |
| `refactor/` | 不改变行为的重构 | `refactor/resizable-engine`   |
| `docs/`     | 文档             | `docs/user-docs`              |
| `chore/`    | 依赖、工具、CI   | `chore/biome-2.6.4`           |
| `test/`     | 只改测试         | `test/tabs-coverage`          |

- 分支内的提交也按职责拆分（实现 / 测试 / 文档可以放在同一个分支，但不要塞进同一个提交）。
- PR 的目标分支是 `main`。
- **PR 合并后必须立即删除对应的功能分支（本地与远程都要删）**，这条是硬性规则，不是建议：
  - 合并后在 GitHub 上点 “Delete branch”，或执行 `git push origin --delete <branch>`；
  - 删除本地分支 `git branch -d <branch>`（已合并才删；`-d` 拒绝时先确认是否真的未合并）；
  - 合并后继续在旧分支上追加提交会导致改动“游离”在 `main` 之外，是返工与冲突的主要来源；
  - 定期清理遗留分支：`git fetch --prune` 后可用 `git branch --merged origin/main`（本地）与 `git branch -r --merged origin/main`（远程）找出已合并分支。只删已合并的；未合并的分支（例如被放弃的 WIP）需要先确认归属再处理。
- 有依赖关系的改动用 stacked PR：后一个 PR 的 base 指向被依赖的分支，前一个合并后 GitHub 会自动把 base 改成 `main`。
- 合并前必须通过 `bun run check`、`bun run test:coverage`、`bun run check:branches`；不要绕过 PR 直接 push。
- 提交信息用 Conventional Commits（`feat(...)` / `fix(...)` / `docs(...)` 等），破坏性变更加 `!`。

## 目录结构

```
src/
├── index.ts                 # 总出口：导出所有组件 + hooks + utils，并 import 样式
├── components/<name>/       # 一个组件一个目录（kebab-case）
├── lib/index.ts             # 兼容出口：re-export @neut/positioner
├── types/                   # BaseProps / PolymorphicProps 等公共类型
├── utils/                   # cn、mergeRefs、logger、getStyleValue、
│                            # callEventHandler、createChangeEventDetails、clamp、
│                            # toKebabCase、roving-navigation
├── hooks/                   # 跨组件 hooks（useScrollLock / useScrollEdges / useFontLoader）
└── styles/                  # Tailwind 入口、动画、效果、i18n 字体

packages/
└── positioner/              # 自研 Solid 定位引擎（private workspace 包）
    ├── src/
    └── tests/

tests/                       # 组件测试：与 src/ 一一镜像（源码目录里禁止放测试）
docs/                        # 使用者/贡献者文档：上手、架构、组件目录、定位器、自定义组件
dev/                         # Solid Router playground：examples + pages + routes.ts
example/                     # 独立的消费者示例工程（Vite alias 直接消费仓库源码），不参与根检查
dist/                        # 构建产物，gitignored，不要手改
vitest.config.ts             # 测试与覆盖率门槛（百分比地板 + check:branches 精确门禁）
vitest.setup.ts              # jsdom polyfill + 每个用例后的清理
TESTING.md                   # 测试撰写规则（强制）：覆盖率、必测清单、反作弊条款
```

- 路径别名 `~/*` → `src/*`、`~tests/*` → `tests/*`、`@neut/positioner` → `packages/positioner/src`
  （见 `tsconfig.json` 与 `vitest.config.ts`）。测试引用被测源码用 `~/*`，测试之间引用脚手架用 `~tests/*`。
- 根 `tsconfig.json` 的 `exclude` 包含 `./dev` 与 `example`，即 `bun run check` **不会**
  类型检查它们；改动 dev 后请用 `bun run dev`/`vite build ./dev` 验证。

## 组件文件结构（强约定）

简单组件可以是扁平文件（参考 `src/components/button/`）：

```
button/
├── Button.tsx
├── Button.types.ts
├── Button.styles.ts
└── index.ts
```

有子组件或状态的组件按子组件拆目录（参考 `tabs/`、`select/`、`context-menu/`）：

```
<component>/
├── index.ts                 # 公开出口：组件 + 公开类型
├── <Component>/             # 根状态组件
│   ├── index.ts
│   ├── <Component>.tsx
│   ├── <Component>.types.ts
│   ├── <Component>.context.ts(x)   # Context + useXxxContext
│   └── use<Component>.ts           # 交互算法（可独立推理/测试）
├── <SubComponent>/
│   ├── index.ts
│   ├── <SubComponent>.tsx
│   ├── <SubComponent>.types.ts
│   ├── <SubComponent>.styles.ts    # 可选：样式与渲染分离
│   └── use<SubComponent>.ts        # 可选
└── <component>.styles.ts / <component>.utils.ts / <component>.types.ts  # 共享内部文件
```

## 开发原则

本项目遵循SRP，必须遵守如下原则：

- 单文件只能承担一个职责，渲染 / 状态 / 交互算法 / ARIA 语义互相解耦。
- 函数也只能承担一个职责；
- 函数体一般不能超过 20 行，如果必须写 20 行以上的函数需要在函数注释中说明不可拆分的理由。
- 非平凡组件请在组件目录下补一份 `DESIGN.md`（格式参考 `src/components/tabs/DESIGN.md`：状态、移植目标、SRP 分工表、文件结构）。
  面向使用者的 API 说明放 `docs/`（`docs/components.md` 或 `docs/components/<name>.md`）；两者都要随实现更新。
  文档示例里的 `@neut/ui` import 有机械守卫（`bun run check:docs`，也随 `check:ci` 执行）。
- 覆盖率采用**两层门禁**（细则见 `TESTING.md` §1.1/§1.3）：`bun run test:coverage` 的百分比阈值
  是粗筛（functions 100%，statements/lines 99.8%，branches 92.5%，为 Solid JSX 归因产物留余量）；
  `bun run check:branches` 才是精确门禁，不允许任何一条真实源码缺口。
  **测试用例一律放在 `tests/`（或 `packages/positioner/tests/`）下、与源码镜像的路径里，
  源码目录中不得出现任何测试文件**：
  `src/components/toast/Toast/Toast.tsx` 对应 `tests/components/toast/Toast/Toast.test.tsx`；
  跨子组件的组合行为放 `<component>.integration.test.tsx`。命名、分层、别名与必测清单见 `TESTING.md` §3/§5.3。
- 重构必须"小步、可验证、可回滚"：
  - 先补/确认用例，再动结构——覆盖率就是重构的安全网；
  - 一步只做一件事（拆一个函数、搬一个文件、改一处引用），做完立刻`bunx tsc -b`、`bunx biome check src`，并跑相关用例；
  - 每步通过后**单独提交**；跑不绿就 `git checkout` 回滚，绝不留半成品；
  - **不要用正则/脚本去切源码结构**（按名字找函数、按花括号配平）：名字会重复、
    签名里会有对象类型、相邻函数容易被一起吃掉。要手工改，或用带 `assert` 的一次性脚本，并在写回前核对（例如断言抽取结果里关键标识只出现一次）；
  - 批量改写导入后逐条核对 `tsc` 报错。

## 编码约定

### Solid 惯用法

- 用 `createSignal` / `createMemo` / `createEffect` / `onSettled` / `createUniqueId`；
  对外类型用 `Accessor<T>`。Solid 2 的 `createEffect` 必须是 `(compute, effect)` 两参数：
  compute 只读依赖，effect 做命令式副作用并返回 cleanup；一次性挂载用 `onSettled` 返回 teardown。
  `createTrackedEffect` 是 Solid 1 迁移辅助、Solid 2 已标记 deprecated，本仓库**禁止使用**
  （CI 有机械守卫：`check:solid2` 同时拦截 `solid-js/web` / `solid-js/store` / `splitProps` /
  `mergeProps` / `onMount` / `<Dynamic>` / `classList=` / `createTrackedEffect`）；确需"跟踪 + 副作用同域"时，把读取写进 compute、副作用写进 apply。
- **受控/非受控双模式**是统一模式：
  `props.value !== undefined` 即受控（只回调、不写内部状态），否则写内部信号并照常回调。
  根组件状态收敛在一个 Context 组件（`<XContext value={...}>`）中，子组件通过
  `useXxxContext("组件名")` 消费；缺失时抛出中文错误（`<X> 必须渲染在 <Y> 内部`）。
- 属性拆分用 `omit`，默认值合并用 `merge`（Solid 2 中显式 `undefined` 会覆盖默认值，
  内部包装组件不要透传未定义的 prop）。
- 事件绑定有两种既定写法，按是否需要暴露同名 prop 选择：
  - 组件**不**暴露该事件 prop：用 `addEventListener`（在 `createRefEffect` 或 `createEffect` 中绑定并返回解绑函数），
    这样调用方自己的 `onClick`/`onContextMenu` 不会被覆盖。
  - 组件**要**暴露该事件 prop：显式 `omit` 出来并在内部调用用户回调，避免双触发。
  - 内部行为与用户处理器**必须组合**而不是互相覆盖：先 `callEventHandler(user, event)`，
    用户 `preventDefault()` 表示"我自己处理"、此时跳过内部逻辑，否则继续执行内部行为；
    对应的 key 必须写进 `omit` 列表，`{...others}` 不得再把用户处理器原样透传回来
    （否则 spread 顺序会让其中一方静默失效，这正是本仓库 P3-10 修掉的一类缺陷）。

### 多态组件

用 `~/types` 的 `PolymorphicProps<T, Extra, EnableAs>`，通过 `component` 指定真实标签/组件，
在组件体内用 Solid 2 的 `dynamic()` 创建稳定组件后再渲染：

```ts
export type ContextMenuTriggerProps<T extends ValidComponent = "div"> =
  PolymorphicProps<T>;
```

```tsx
const Component = dynamic(() => props.component ?? "div");

<Component {...omit(props, "component")} ref={mergeRefs(...)} />
```

- 需要透传 ref 时用 `mergeRefs(内部ref, forwardRef(() => props.ref), ...)`：
  ref 回调运行在未跟踪作用域，直接读 merge/props 视图会触发 `STRICT_READ_UNTRACKED`，
  `forwardRef` 内部用 `untrack` 声明"只取一次"，并支持 Solid 2 的嵌套 ref 数组。
- 默认标签：`Button` = `"button"`，`ContextMenuTrigger` = `"div"`。
- 参考实现：`button/Button`、`tooltip/TooltipTrigger`、`context-menu/ContextMenuTrigger`。

### 样式

- Tailwind v4（`@tailwindcss/vite`），类名合并工具是 `cn`（`~/utils`，直接来自 `cn` 包）。
- 多变体组件用 `class-variance-authority`；较大的样式常量抽到 `Xxx.styles.ts`。
- 组件的公开/主要渲染元素按约定带 `data-slot="<component>-<part>"`，命名与 shadcn 对齐
  （如 `context-menu-content`、`tooltip-trigger`）；少数内部辅助元素可以没有 `data-slot`。
- 状态样式统一走 `data-*` 变体：`data-open:`、`data-closed:`、`data-highlighted:`、
  `data-disabled:`、`data-inset:`、`data-[variant=destructive]:` 等。
  本实现常把 shadcn 的 `focus:` 换成 `data-highlighted:`（焦点留在浮层上、用
  `aria-activedescendant` 表达高亮），改动时保持全局一致。

### 注释与语言

- 源码注释、错误信息、`DESIGN.md` 一律用**中文**；README 保持中英双份（`README.zh-CN.md`）。
- 注释讲"为什么"（设计取舍、踩过的坑），不要复述代码在做什么。既有注释请保留。

## API 对齐策略

- 移植 Base UI（`@base-ui/react`）的语义时，先读它的 props 表与 `ChangeEventDetails`，
  再决定 Solid 侧类型；`onOpenChange` 等回调第二参为事件详情对象
  （`reason` / `event` / `trigger` / `cancel()` / `allowPropagation()` / `isCanceled`）。
- 不引入任何上游组件库运行时依赖，全部手写；需要浮层能力时用 `packages/positioner`（组件侧仍从 `~/lib` 消费兼容出口）。
- 默认值尽量与 Base UI / shadcn 保持一致（例如菜单 `modal` 默认 `true`、`loopFocus` 默认 `true`）。

## 浮层与定位

`packages/positioner` 是自研的 Solid 定位引擎（private workspace 包），入口是 `createPositioner(reference, floating, options)`：

- middleware：`offset` / `flip` / `shift` / `size` / `hide` / `arrow` / `containingBlockOffset`。
- 虚拟锚点（右键坐标、光标跟随）用 `createVirtualElement({ x, y, contextElement })`。
- **两层结构**是既定模式：外层只做 `transform: translate()` 定位，内层做视觉与进出场动画。
  同一个元素不能同时承担"定位 transform"和"动画 transform"，否则动画期间定位会被顶掉。
- 打开时若要等子元素测量后再播放动画，用 `requestAnimationFrame` 延后一帧再置 `data-open`（参考 `popover`/`select`）。

## 构建与打包

- `vite.config.ts` 以 **library 模式**构建：自动扫描 `src/components/*/index.ts`、
  `src/hooks/index.ts`、`src/utils/index.ts` 作为入口，`preserveModules` 输出，
  由 `unplugin-dts` 生成 `.d.ts`。
- 因此**新增一个顶层组件后**：
  1. 建立 `src/components/<name>/index.ts` 作为公开出口；
  2. 在 `src/index.ts` 增加 `export * from "~/components/<name>";`；
  3. 无需改 `vite.config.ts`（入口会自动发现）。
- `package.json` 的 `exports` 提供 `@neut/ui`、`/hooks`、`/hooks/*`、`/utils`、`/utils/*`、
  `/components/*`。
- `dist/` 是生成物，不要手改，也不要提交（已在 `.gitignore`）。

## dev playground

`dev/` 是一个 Solid Router 应用，根布局与侧边栏在 `dev/App.tsx`，路由表在 `dev/routes.ts`。
新增一个组件的演示页：

1. `dev/examples/<name>.tsx`：导出 `Section[]`（`{ id, title, description, component }`），
   用 `./shared` 的 `ComponentPage` / `SectionBlock` 组织；
2. `dev/pages/<name>-page.tsx`：`<ComponentPage id title description sections={...} />`；
3. `dev/routes.ts`：`lazy(() => import("./pages/<name>-page"))` 并加进 `routes`。

演示示例尽量与 shadcn 官方示例保持结构一致（含 `ContextMenuGroup`/`ContextMenuLabel` 的层级、
`inset` 用法等），方便逐条对照。

## 常见任务清单

- **新增组件**：建目录 → 写 `types/context/useXxx/Xxx.tsx/index.ts` → 更新 `src/index.ts`
  → 加 dev 示例与路由 → **在 `tests/` 的镜像路径下按 `TESTING.md` 写测试并跑绿两层覆盖率门禁**
  → 更新 `docs/components.md`（复杂组件再加 `docs/components/<name>.md` 与 `DESIGN.md`）
  → `bun run check` → `bun run build`。
- **修改公开 API**：同步更新 `*.types.ts`、组件注释里的 `@example`、`index.ts` 导出、
  dev 示例、测试；破坏性变更在提交信息里用 `!` 标注（仓库历史有先例，如
  `feat(toggle-group)!:`）。
- **改交互行为**：先对照 Base UI 的对应部件语义；把"为什么"写进注释，必要时补 `DESIGN.md`。
- **修 bug**：先写一个能复现的失败测试，再改实现，保留该测试作为回归用例（`TESTING.md` §7）。

## 验证要求

改完必须至少跑通：

```bash
bunx tsc --noEmit     # 或 bun run check（含 biome）
bun run test:coverage # 百分比地板（functions 100%，其余按可达值留余量），见 TESTING.md §1.1
bun run check:branches # 精确门禁：不允许任何一条真实覆盖缺口
bun run build         # 库构建 + d.ts
bun run dev           # http://localhost:7789，手动过一遍受影响的交互
```

涉及 dev 的改动额外用 `vite build ./dev` 确认能构建。

- 每个测试用例都受 `tests/utils/diagnostics.ts` 守卫：控制台出现未登记的
  `[CODE]` 诊断即失败（默认只放行 `REACTIVITY_HALTED`）。测试替身自身缺陷
  才可登记到 `tests/diagnostics.allowlist.ts` 并写明原因（见 TESTING.md §5.8）。
- dev 示例改动同时跑静态冒烟 `tests/dev-examples.test.tsx` 与交互冒烟
  `tests/dev-interactions.test.tsx`（后者会点击触发器/选项、翻月、勾选、滚动）。

## 不要做

- 不要新增 `@radix-ui` / `@base-ui` / `kobalte` 等组件库依赖。
- 不要重新引入 `clsx` 别名，统一使用 `cn`；不要绕过 `packages/positioner` 自己引 floating-ui。
- 不要手改 `dist/`；不要提交 `dist/`、`dev/dist/`。
- 不要给根 `tsconfig.json` 加 `dev`/`example` 的包含项来"顺手"检查它们。
- 不要在 `src/components/*/index.ts` 与 `src/index.ts` 之外额外维护导出清单。
- 不要只改实现却漏掉同步的 `data-slot`、`data-*` 状态属性或中文注释。
- Solid 2 已无原生 `classList` prop，`BaseProps` 只暴露 `class`（`JSX.ClassValue`）。
  旧代码里的 `classList` 语义要合并进 `class` 对象/数组，不要静默丢弃。
- 不要把测试文件、测试脚手架或夹具放进 `src/`（包括"反正只在测试里用"的 helpers）；
  组件测试放 `tests/`，positioner 测试放 `packages/positioner/tests/`，详见 `TESTING.md` §3。
- 不要新增组件/修 bug 却不写测试；不要用 `it.skip`、`it.only`、快照或空洞断言
  凑覆盖率；更不要为了测试变绿去改实现语义（详见 `TESTING.md` §4）。
- 不要替换测试栈（`jest` / `@testing-library/react` / `enzyme` 一律禁止），
  也不要调低 `vitest.config.ts` 里的覆盖率阈值。